package app.helssu.twa;

/** Identifies one visible web step. Each mutation consumes its token. */
final class Workout {
    enum Action { COMPLETE, SKIP }

    private String key;
    private int revision;
    private boolean pending;

    int observe(String step) {
        if (!step.equals(key)) {
            revision++;
            pending = false;
            key = step;
        }
        return revision;
    }

    boolean accept(int token, Action action, boolean rest) {
        if (pending || key == null || token != revision) return false;
        if (action != (rest ? Action.SKIP : Action.COMPLETE)) return false;
        pending = true;
        return true;
    }

    // Only release an unchanged step after a confirmed no-op.
    void releaseStep() {
        pending = false;
        revision++;
    }

    void wake() {
        // Invalidate pre-sleep buttons without replaying or forgetting an unresolved write.
        revision++;
    }

    boolean pending() { return pending; }

    void reset() {
        key = null;
        pending = false;
    }
}
