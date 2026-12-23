package app.helssu.twa;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

public final class WorkoutWidget extends AppWidgetProvider {
    private static final int[] CHOICES = {R.id.sec30, R.id.sec60, R.id.sec90, R.id.sec120, R.id.sec180};
    private static RemoteViews latest;

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        manager.updateAppWidget(ids, latest == null ? idle(context) : latest);
    }

    private static RemoteViews idle(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_idle);
        views.setOnClickPendingIntent(R.id.open, PendingIntent.getActivity(context, 0,
                new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),
                PendingIntent.FLAG_IMMUTABLE));
        return views;
    }

    static void clear(Context context) {
        latest = null;
        AppWidgetManager.getInstance(context).updateAppWidget(
                new ComponentName(context, WorkoutWidget.class), idle(context));
    }

    static void update(WorkoutService service, JSONObject state, long base, int progress,
                       boolean picking, String status) {
        boolean rest = state.optBoolean("rest");
        int color = rest ? 0xff91cbff : 0xff60e5b6;
        int background = rest ? R.drawable.widget_blue : R.drawable.widget_green;
        boolean finished = rest && base >= 0 && base <= SystemClock.elapsedRealtime();
        boolean enabled = status == null && !finished;
        int seconds = state.optInt("restSec");
        picking = picking && enabled && seconds > 0;
        RemoteViews v = new RemoteViews(service.getPackageName(), R.layout.widget_workout);
        v.setTextViewText(R.id.phase, rest ? "다음 세트 준비" : "운동 중");
        v.setTextColor(R.id.phase, color);
        v.setTextViewText(R.id.exercise, state.optString("name"));
        v.setTextViewText(R.id.goal, state.optString("goal"));
        String set = state.optString("set");
        v.setTextViewText(R.id.sets, (rest ? "다음 " : "") + set);
        v.setTextColor(R.id.sets, color);
        v.setImageViewBitmap(R.id.segments, segments(set, color));
        v.setImageViewBitmap(R.id.ring, ring(progress, color));
        v.setTextViewText(R.id.timer_label, rest ? "남은 휴식" : "운동 시간");
        boolean ticking = base >= 0 && !finished;
        v.setViewVisibility(R.id.timer, ticking ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.zero, ticking ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.zero, finished ? "00:00" : "--:--");
        v.setChronometerCountDown(R.id.timer, rest);
        v.setChronometer(R.id.timer, base, null, ticking);
        v.setViewVisibility(R.id.actions, picking ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.picker, picking ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.primary, finished ? "휴식 완료" : rest ? "휴식 끝내기" : "✓  세트 완료");
        v.setInt(R.id.primary, "setBackgroundResource", background);
        v.setOnClickPendingIntent(R.id.primary, enabled ? service.tap(rest ? "SKIP" : "COMPLETE", 0) : null);
        v.setViewVisibility(R.id.settings, seconds > 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.settings, "휴식  " + WorkoutCard.duration(seconds) + " ⌄");
        v.setOnClickPendingIntent(R.id.settings, enabled ? service.tap("PICK", 0) : null);
        if (picking) {
            for (int i = 0; i < CHOICES.length; i++) {
                int sec = WorkoutCard.preset(i);
                v.setTextViewText(CHOICES[i], WorkoutCard.duration(sec));
                v.setTextColor(CHOICES[i], seconds == sec ? color : 0xffffffff);
                v.setOnClickPendingIntent(CHOICES[i], service.tap("PICK_" + sec, sec));
            }
        }
        v.setTextViewText(R.id.hint, status != null ? status : picking ? "오늘 남은 운동 · 다음 휴식부터 적용"
                : rest ? "휴식 종료 시 진동 2회" : "세트 완료 시 내 기록에 저장돼요");
        latest = v;
        AppWidgetManager.getInstance(service).updateAppWidget(new ComponentName(service, WorkoutWidget.class), v);
    }

    private static Bitmap ring(int percent, int color) {
        Bitmap image = Bitmap.createBitmap(240, 240, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(image);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(12);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setColor(0xff404752);
        canvas.drawCircle(120, 120, 111, paint);
        paint.setColor(color);
        if (percent > 0) canvas.drawArc(9, 9, 231, 231, -90, percent * 3.6f, false, paint);
        return image;
    }

    private static Bitmap segments(String set, int color) {
        Bitmap image = Bitmap.createBitmap(240, 12, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(image);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        int total = WorkoutCard.totalSets(set);
        int completed = WorkoutCard.completedSets(set);
        float width = 240f / Math.max(1, total);
        for (int i = 0; i < total; i++) {
            paint.setColor(i < completed ? color : 0xff404752);
            canvas.drawRoundRect(i * width, 0, (i + 0.86f) * width, 12, 5, 5, paint);
        }
        return image;
    }
}
