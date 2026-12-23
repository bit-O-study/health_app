package app.helssu.twa;

/** The system owns the lock screen. Keep account content hidden until unlock. */
enum WorkoutScreen {
    WEB, HIDDEN;

    boolean useWebBack(boolean hasHistory) {
        return this == WEB && hasHistory;
    }

    static WorkoutScreen select(boolean interactive, boolean locked) {
        return interactive && !locked ? WEB : HIDDEN;
    }
}
