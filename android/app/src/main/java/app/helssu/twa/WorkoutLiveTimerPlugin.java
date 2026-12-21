package app.helssu.twa;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WorkoutLiveTimer")
public class WorkoutLiveTimerPlugin extends Plugin {
    private static final String CHANNEL_ID = "workout_live_timer";
    private static final int NOTIFICATION_ID = 1;

    @PluginMethod
    public void update(PluginCall call) {
        if (Build.VERSION.SDK_INT < 36) {
            call.resolve();
            return;
        }

        Context context = getContext();
        NotificationManagerCompat notifications = NotificationManagerCompat.from(context);
        Long runningSince = call.getLong("runningSince");
        String pausedElapsed = call.getString("pausedElapsed");
        if (runningSince == null && pausedElapsed == null) {
            notifications.cancel(CHANNEL_ID, NOTIFICATION_ID);
            call.resolve();
            return;
        }
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED || !notifications.canPostPromotedNotifications()) {
            call.resolve();
            return;
        }

        notifications.createNotificationChannel(new NotificationChannel(
                CHANNEL_ID,
                context.getString(R.string.workout_live_timer_channel),
                NotificationManager.IMPORTANCE_LOW));

        Intent launch = new Intent(context, MainActivity.class).setAction(Intent.ACTION_MAIN);
        PendingIntent openApp = PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder notification = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_helssu)
                .setContentIntent(openApp)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(true)
                .setOngoing(true)
                .setRequestPromotedOngoing(true);
        if (runningSince != null) {
            notification.setContentTitle(context.getString(R.string.workout_live_timer_running))
                    .setWhen(runningSince)
                    .setShowWhen(true)
                    .setUsesChronometer(true);
        } else {
            notification.setContentTitle(context.getString(R.string.workout_live_timer_paused))
                    .setContentText(pausedElapsed)
                    .setShortCriticalText(pausedElapsed)
                    .setShowWhen(false);
        }

        // The same tag and ID replace the previous chronometer when the session is reset.
        notifications.notify(CHANNEL_ID, NOTIFICATION_ID, notification.build());
        call.resolve();
    }
}
