package app.helssu.twa;

import android.app.Notification;
import android.app.AlarmManager;
import android.app.KeyguardManager;
import android.os.PowerManager;
import android.media.AudioAttributes;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Binder;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.webkit.WebView;
import android.widget.Toast;
import java.io.IOException;
import java.util.Scanner;
import org.json.JSONException;
import org.json.JSONObject;

public class WorkoutService extends Service {
    static final String CHANNEL = "live_workout";
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Workout guard = new Workout();
    private final Controls controls = new Controls();
    private String script;
    private WebView web;
    private JSONObject state;
    private int token;
    private int generation;
    private long issued;
    private long base;
    private boolean editingRest;
    private boolean widgetPicker;
    private final long session = SystemClock.elapsedRealtimeNanos();
    private int lastProgress = -1;
    private final WorkoutClock clock = new WorkoutClock();
    private final Handler expiry = new Handler(Looper.getMainLooper());
    private final AlarmManager.OnAlarmListener restEnd = this::onRestEnd;
    private long scheduledDeadline = -1;
    private final Handler titleHandler = new Handler(Looper.getMainLooper());
    private Notification.Builder timedCard;

    private boolean useTitleClock() {
        return Build.VERSION.SDK_INT >= 36 && "samsung".equalsIgnoreCase(Build.MANUFACTURER)
                && getSystemService(PowerManager.class).isInteractive()
                && getSystemService(KeyguardManager.class).isKeyguardLocked();
    }

    // Only refresh the system card. Never poll the WebView or redraw the widget for a tick.
    private void tickTitle() {
        if (timedCard == null || state == null) return;
        long now = SystemClock.elapsedRealtime();
        boolean rest = state.optBoolean("rest");
        if (!useTitleClock() || (rest && now >= base)) {
            render();
            return;
        }
        long millis = rest ? base - now : Math.max(0, now - base);
        timedCard.setContentTitle(WorkoutCard.title(state.optString("name"), millis, rest));
        getSystemService(NotificationManager.class).notify(1, timedCard.build());
        scheduleTitleTick(now);
    }

    private void scheduleTitleTick(long now) {
        titleHandler.postDelayed(this::tickTitle, 1000 - Math.floorMod(now - base, 1000L));
    }

    private void stopTitleClock() {
        titleHandler.removeCallbacksAndMessages(null);
        timedCard = null;
    }

    private void onRestEnd() {
        scheduledDeadline = -1;
        if (state == null || !state.optBoolean("rest") || guard.pending()) return;
        // Recheck a last-second skip or extension in the visible web UI.
        if (web.isShown() && web.hasWindowFocus()) {
            handler.removeCallbacks(refresh);
            handler.removeCallbacks(timeout);
            read(null);
        } else render();
    }

    private void cancelExpiry() {
        if (scheduledDeadline == -1) return;
        scheduledDeadline = -1;
        expiry.removeCallbacksAndMessages(null);
        getSystemService(AlarmManager.class).cancel(restEnd);
    }

    private void scheduleExpiry(long left) {
        if (scheduledDeadline == base) return;
        cancelExpiry();
        scheduledDeadline = base;
        // The listener only needs to live as long as this foreground workout service.
        try {
            getSystemService(AlarmManager.class).setExact(AlarmManager.ELAPSED_REALTIME_WAKEUP,
                    base, "helssu:rest", restEnd, expiry);
        } catch (SecurityException blocked) {
            expiry.postDelayed(restEnd::onAlarm, left);
        }
    }

    private void vibrateRestEnd() {
        Vibrator motor = getSystemService(Vibrator.class);
        if (motor != null && motor.hasVibrator()) {
            VibrationEffect effect = motor.hasAmplitudeControl()
                    ? VibrationEffect.createWaveform(WorkoutClock.pulses(), WorkoutClock.amplitudes(), -1)
                    : VibrationEffect.createWaveform(WorkoutClock.pulses(), -1);
            if (Build.VERSION.SDK_INT >= 33) {
                motor.vibrate(effect, new VibrationAttributes.Builder()
                        .setUsage(VibrationAttributes.USAGE_ALARM).build());
            } else {
                motor.vibrate(effect, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
            }
        }
    }
    // Handler delays pause during deep sleep. Clear an expired notification on wake.
    private final BroadcastReceiver wake = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            if (state != null && (timedCard != null || useTitleClock() ||
                    (state.optBoolean("rest") && base >= 0 && clock.remaining(SystemClock.elapsedRealtime()) == 0))) render();
        }
    };
    private String status;
    private int missingReads;
    private boolean sending;
    private final Runnable refresh = () -> read(null);

    private void showStatus(String message) {
        if (message.equals(status)) return;
        status = message;
        if (state != null) render();
    }

    // A suspended WebView may never return its old callback. Only retry reads.
    private final Runnable timeout = () -> {
        sending = false;
        showStatus("운동 화면 응답 대기 중…");
        read(null);
    };

    static NotificationChannel channel() {
        NotificationChannel channel = new NotificationChannel(CHANNEL, "운동 조작", NotificationManager.IMPORTANCE_DEFAULT);
        channel.setShowBadge(false);
        channel.setSound(null, null);
        channel.enableVibration(false);
        return channel;
    }

    @Override public void onCreate() {
        super.onCreate();
        IntentFilter display = new IntentFilter(Intent.ACTION_SCREEN_ON);
        display.addAction(Intent.ACTION_SCREEN_OFF);
        display.addAction(Intent.ACTION_USER_PRESENT);
        registerReceiver(wake, display);
        try (Scanner reader = new Scanner(getAssets().open("guided.js"), "UTF-8")) {
            script = reader.useDelimiter("\\A").next();
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    final class Controls extends Binder {
        boolean connected() { return web != null; }

        void resume() {
            if (web == null || state == null || sending) return;
            handler.removeCallbacksAndMessages(null);
            guard.wake();
            missingReads = 0;
            showStatus("운동 상태 확인 중…");
            read(null);
        }

        void connect(WebView view, Runnable ready) {
            if (web != null) disconnect();
            web = view;
            read(ready);
        }

        void detach(WebView view) {
            if (web == view) disconnect();
        }

        void press(Workout.Action action, int revision) {
            if (state == null || status != null || !guard.accept(revision, action, state.optBoolean("rest"))) return;
            if (action == Workout.Action.SKIP) cancelExpiry();
            handler.removeCallbacksAndMessages(null);
            int current = ++generation;
            issued = SystemClock.elapsedRealtime();
            sending = true;
            showStatus("반영 중…");
            handler.postDelayed(timeout, 4000);
            String command = script + "(" + JSONObject.quote(action.name()) + "," + JSONObject.quote(state.optString("key")) + ")";
            web.evaluateJavascript(command, result -> {
                if (generation != current) return;
                handler.removeCallbacks(timeout);
                sending = false;
                if ("false".equals(result)) {
                    guard.releaseStep();
                    Toast.makeText(WorkoutService.this, "적용되지 않았어요. 운동 상태와 연결을 확인해 주세요.", Toast.LENGTH_SHORT).show();
                } else if ("true".equals(result) && action == Workout.Action.SKIP) {
                    clock.skipAlert();
                }
                handler.postDelayed(refresh, 350);
            });
        }

        void chooseRest(int seconds, int revision) {
            if (state == null || token != revision || status != null || guard.pending()) return;
            WebView source = web;
            String command = script + "(\"REST_" + seconds + "\"," + JSONObject.quote(state.optString("key")) + ")";
            source.evaluateJavascript(command, result -> {
                if (web != source || state == null) return;
                if (!"true".equals(result)) {
                    Toast.makeText(WorkoutService.this, "휴식 시간을 변경하지 못했어요. 운동 상태를 확인해 주세요.", Toast.LENGTH_SHORT).show();
                } else if (token == revision && !sending && !guard.pending()) {
                    handler.removeCallbacks(refresh);
                    handler.removeCallbacks(timeout);
                    read(null);
                }
            });
        }

    }

    @Override public IBinder onBind(Intent intent) { return controls; }

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        if (state == null) {
            WorkoutWidget.clear(this);
            stopSelf();
        } else if (intent != null && intent.getAction() != null) {
            if (intent.getLongExtra("session", -1) != session) return START_NOT_STICKY;
            if (intent.getIntExtra("token", -1) != token || status != null || guard.pending()) return START_NOT_STICKY;
            String action = intent.getAction();
            if ("PICK".equals(action)) {
                widgetPicker = true;
                render();
            } else if (widgetPicker && action.startsWith("PICK_")) {
                widgetPicker = false;
                int seconds = intent.getIntExtra("seconds", 0);
                render();
                if (seconds != state.optInt("restSec")) controls.chooseRest(seconds, token);
            } else if ("EDIT".equals(action) || "DONE".equals(action)) {
                editingRest = "EDIT".equals(action);
                render();
            } else if (editingRest && action.startsWith("REST_")) {
                int seconds = intent.getIntExtra("seconds", 0);
                if (seconds > 0) controls.chooseRest(seconds, token);
            } else if ("COMPLETE".equals(action) || "SKIP".equals(action)) {
                controls.press(Workout.Action.valueOf(action), token);
            }
        } else render();
        return START_NOT_STICKY;
    }

    private void read(Runnable ready) {
        int current = ++generation;
        if (ready == null) handler.postDelayed(timeout, 4000);
        web.evaluateJavascript(script + "(null,null)", result -> {
            if (current != generation) return;
            handler.removeCallbacks(timeout);
            JSONObject next;
            try {
                next = new JSONObject(result == null ? "" : result);
            } catch (JSONException e) {
                if (ready == null && ++missingReads <= 4) {
                    showStatus("운동 상태 확인 중…");
                    handler.postDelayed(refresh, 500);
                    return;
                }
                disconnect();
                return;
            }
            missingReads = 0;
            if (next.optBoolean("waiting")) {
                if (ready != null) {
                    disconnect();
                    return;
                }
                showStatus("세트 전환 중…");
                handler.postDelayed(refresh, 500);
                return;
            }
            int revision = guard.observe(next.optString("key"));
            long now = SystemClock.elapsedRealtime();
            if (guard.pending()) {
                if (now - issued > 4000) showStatus("운동 화면에서 기록을 확인해 주세요");
                handler.postDelayed(refresh, 500);
                return;
            }
            long seconds = next.optLong("seconds", -1);
            String step = next.optString("name") + "/" + next.optString("set");
            if (state != null && state.optBoolean("rest") && next.optBoolean("rest")
                    && state.optString("key").equals(next.optString("key"))) {
                clock.webExtension(next.optInt("extras") - state.optInt("extras"), now);
            }
            clock.observeSession(next.optString("session"));
            long nextBase = clock.sync(step, next.optBoolean("rest"), seconds, now);
            if (state == null || !state.optString("key").equals(next.optString("key"))) {
                editingRest = widgetPicker = false;
            }
            boolean changed = state == null || status != null || revision != token || nextBase != base ||
                    next.optInt("restSec") != state.optInt("restSec");
            status = null;
            state = next;
            token = revision;
            if (changed) base = nextBase;
            if (ready != null) ready.run();
            else if (changed || (next.optBoolean("rest") && Math.abs(progress(now) - lastProgress) >= 5)) render();
            else if (clock.takeAlert(now)) {
                vibrateRestEnd();
                render();
            }
            // The activity may detach during ready() if it just went into the background.
            if (generation == current && web != null) handler.postDelayed(refresh, 1000);
        });
    }

    private void render() {
        stopTitleClock();
        long now = SystemClock.elapsedRealtime();
        boolean rest = state.optBoolean("rest");
        long left = clock.remaining(now);
        int seconds = state.optInt("restSec");
        String set = state.optString("set");
        String details = WorkoutCard.details(state.optString("goal"), set, rest);
        boolean titleClock = base >= 0 && useTitleClock();
        long millis = rest ? left : Math.max(0, now - base);
        if (editingRest) details = "오늘 남은 운동 · 다음 휴식부터 " + WorkoutCard.duration(seconds);
        Notification.Builder card = new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_barbell)
                .setColor(rest ? 0xff91cbff : 0xff60e5b6)
                .setSubText(rest ? "남은 휴식  ·  종료 시 진동 2회" : "운동 중")
                .setCategory(Notification.CATEGORY_PROGRESS)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(true).setOngoing(true)
                .setContentTitle(WorkoutCard.title(state.optString("name"), titleClock ? millis : -1, rest))
                .setContentText(status != null ? status : details)
                .setContentIntent(PendingIntent.getActivity(this, 0,
                        new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),
                        PendingIntent.FLAG_IMMUTABLE));
        if (Build.VERSION.SDK_INT >= 31) card.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        if (Build.VERSION.SDK_INT >= 36 && getSystemService(NotificationManager.class).canPostPromotedNotifications()) {
            card.getExtras().putBoolean(androidx.core.app.NotificationCompat.EXTRA_REQUEST_PROMOTED_ONGOING, true);
        }
        lastProgress = progress(now);
        if (lastProgress >= 0) card.setProgress(100, lastProgress, false);
        if (titleClock && status == null && !editingRest) {
            String expanded = WorkoutCard.details(state.optString("goal"), set, rest, true);
            if (!expanded.equals(details)) card.setStyle(new Notification.BigTextStyle().bigText(expanded));
        }
        if (rest && left > 0 && !guard.pending()) scheduleExpiry(left);
        else cancelExpiry();
        if (rest && base >= 0 && left == 0) {
            if (!guard.pending() && clock.takeAlert(now)) vibrateRestEnd();
            card.setShowWhen(false).setSubText("휴식 완료").setContentText(details);
        } else if (titleClock) {
            card.setShowWhen(false);
            timedCard = card;
            scheduleTitleTick(now);
        } else if (base >= 0) card.setWhen(System.currentTimeMillis() + base - now)
                .setUsesChronometer(true).setChronometerCountDown(state.optBoolean("rest"));
        else card.setShowWhen(false);
        if (status == null && !guard.pending() && !(rest && base >= 0 && left == 0)) {
            if (editingRest) {
                int shorter = WorkoutCard.adjacent(seconds, -1);
                int longer = WorkoutCard.adjacent(seconds, 1);
                if (shorter > 0) button(card, "REST_" + shorter, "− " + WorkoutCard.duration(shorter), shorter);
                button(card, "DONE", "완료", 0);
                if (longer > 0) button(card, "REST_" + longer, "+ " + WorkoutCard.duration(longer), longer);
            } else {
                button(card, rest ? "SKIP" : "COMPLETE", state.optString("label"), 0);
                if (seconds > 0) button(card, "EDIT", "휴식 " + WorkoutCard.duration(seconds), 0);
            }
        }
        startForeground(1, card.build());
        WorkoutWidget.update(this, state, base, lastProgress, widgetPicker, status);
    }

    private int progress(long now) {
        return WorkoutCard.progress(state.optString("set"), state.optBoolean("rest"), clock.remaining(now), clock.durationMs());
    }

    private void button(Notification.Builder card, String action, String label, int seconds) {
        card.addAction(new Notification.Action.Builder(null, label, tap(action, seconds)).build());
    }

    PendingIntent tap(String action, int seconds) {
        Intent intent = new Intent(this, WorkoutService.class).setAction(action)
                .setData(android.net.Uri.parse("helssu-widget://session/" + session))
                .putExtra("session", session).putExtra("token", token).putExtra("seconds", seconds);
        return PendingIntent.getService(this, token, intent, PendingIntent.FLAG_IMMUTABLE);
    }

    private void disconnect() {
        stopTitleClock();
        generation++;
        handler.removeCallbacksAndMessages(null);
        guard.reset();
        clock.reset();
        cancelExpiry();
        status = null;
        sending = false;
        missingReads = 0;
        state = null;
        web = null;
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
        editingRest = widgetPicker = false;
        WorkoutWidget.clear(this);
    }

    @Override public void onDestroy() {
        stopTitleClock();
        WorkoutWidget.clear(this);
        unregisterReceiver(wake);
        cancelExpiry();
        handler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }
}
