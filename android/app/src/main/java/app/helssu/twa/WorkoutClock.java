package app.helssu.twa;

/** WebView can repeat old, rounded seconds after sleep. Keep time on elapsedRealtime. */
final class WorkoutClock {
    private String session;
    private long started = -1;
    private long deadline = -1;
    private long durationMs;
    private String restKey;
    private boolean alertPending;
    private boolean confirmedEnd;

    static long[] pulses() { return new long[]{0, 180, 100, 180}; }
    static int[] amplitudes() { return new int[]{0, 255, 0, 255}; }

    boolean takeAlert(long now) {
        if (!alertPending || now < deadline) return false;
        alertPending = false;
        return now - deadline <= 5000;
    }

    void skipAlert() { alertPending = false; }

    // A reset can happen on the same set. Keep any active rest deadline intact.
    void observeSession(String id) {
        if (id.isEmpty() || id.equals(session)) return;
        session = id;
        started = -1;
    }

    long sync(String key, boolean rest, long seconds, long now) {
        if (!rest) {
            durationMs = 0;
            alertPending = false;
            restKey = null;
            deadline = -1;
            if (seconds >= 0) {
                long sample = now - seconds * 1000;
                if (started == -1 || sample < started - 1000) started = sample;
            }
            return started;
        }
        if (!key.equals(restKey)) {
            durationMs = 0;
            alertPending = false;
            restKey = key;
            deadline = -1;
        }
        if (seconds < 0) return deadline;
        long sample = now + seconds * 1000;
        // A stale DOM sample cannot extend a rest or undo an acknowledged +30.
        if (deadline == -1) {
            confirmedEnd = false;
            durationMs = seconds * 1000;
            deadline = sample;
            alertPending = seconds > 0;
        }
        if (seconds == 0) {
            confirmedEnd = true;
            deadline = Math.min(deadline, now);
        }
        return deadline;
    }

    long durationMs() { return durationMs; }

    void webExtension(int count, long now) {
        if (alertPending && !confirmedEnd && count > 0 && now <= deadline + 1500) {
            deadline += count * 30000L;
            durationMs += count * 30000L;
        }
    }

    long remaining(long now) {
        return Math.max(0, deadline - now);
    }

    void reset() {
        session = null;
        durationMs = 0;
        alertPending = false;
        started = deadline = -1;
        restKey = null;
    }
}
