package app.helssu.twa;

import static app.helssu.twa.Workout.Action.*;
import static org.junit.Assert.*;
import org.junit.Test;

public class WorkoutTest {
    private final Workout workout = new Workout();

    @Test public void resetOnSameSetRestartsElapsedClock() {
        WorkoutClock clock = new WorkoutClock();
        clock.observeSession("one");
        assertEquals(10000, clock.sync("squat", false, 64, 74000));
        clock.observeSession("one");
        assertEquals(10000, clock.sync("squat", false, 64, 78000));
        clock.observeSession("two");
        assertEquals(79000, clock.sync("squat", false, 0, 79000));
        assertEquals(79000, clock.sync("next", false, 1, 80000));
    }

    @Test public void resetDuringRestKeepsDeadlineAndRestartsElapsedClock() {
        WorkoutClock clock = new WorkoutClock();
        clock.observeSession("one");
        clock.sync("set", false, 60, 70000);
        clock.sync("rest", true, 30, 71000);
        clock.observeSession("two");
        assertEquals(101000, clock.sync("rest", true, 30, 75000));
        assertTrue(clock.takeAlert(101000));
        assertEquals(75000, clock.sync("next", false, 26, 101000));
    }

    @Test public void webExtensionMovesPulsePastTheOldDeadline() {
        WorkoutClock clock = new WorkoutClock();
        clock.sync("rest", true, 30, 0);
        clock.webExtension(1, 30100);
        assertFalse(clock.takeAlert(30100));
        assertTrue(clock.takeAlert(60000));
    }

    @Test public void restAlarmHasTwoDistinctFullStrengthPulses() {
        assertEquals(WorkoutClock.pulses().length, WorkoutClock.amplitudes().length);
        assertArrayEquals(new int[]{0, 255, 0, 255}, WorkoutClock.amplitudes());
    }

    @Test public void onlyOneDoublePulseAcrossExpiryAndWake() {
        WorkoutClock clock = new WorkoutClock();
        assertArrayEquals(new long[]{0, 180, 100, 180}, WorkoutClock.pulses());
        clock.sync("one", true, 30, 1000);
        assertFalse(clock.takeAlert(30999));
        assertTrue(clock.takeAlert(31000));
        clock.sync("one", true, 0, 31100);
        assertFalse(clock.takeAlert(31100));
        clock.sync("two", true, 30, 32000);
        clock.sync("two", true, 0, 61500);
        assertTrue(clock.takeAlert(61500));
    }

    @Test public void skipDisconnectAndStaleRestNeverBuzz() {
        WorkoutClock clock = new WorkoutClock();
        clock.sync("one", true, 10, 0);
        clock.skipAlert();
        clock.sync("one", true, 0, 10000);
        assertFalse(clock.takeAlert(10000));
        clock.sync("two", true, 10, 11000);
        clock.reset();
        assertFalse(clock.takeAlert(21000));
        clock.sync("three", true, 0, 22000);
        assertFalse(clock.takeAlert(22000));
        clock.sync("four", true, 10, 23000);
        assertFalse(clock.takeAlert(50000));
        clock.sync("five", true, 10, 51000);
        clock.sync("work", false, 8, 53000);
        assertFalse(clock.takeAlert(61000));
    }

    @Test public void delayedRestSamplesCannotMoveTheDeadlineAfterWake() {
        WorkoutClock clock = new WorkoutClock();
        assertEquals(40000, clock.sync("rest", true, 30, 10000));
        assertEquals(40000, clock.sync("rest", true, 30, 20000));
        assertEquals(40000, clock.sync("rest", true, 29, 25000));
        assertEquals(40000, clock.sync("rest", true, 30, 26000));
        assertEquals(40000, clock.sync("rest", true, -1, 42000));
        assertEquals(0, clock.remaining(42000));
        assertEquals(40000, clock.sync("rest", true, 1, 43000));
        assertEquals(0, clock.remaining(43000));
    }

    @Test public void extensionAppliesOnceAndNewRestGetsItsOwnDeadline() {
        WorkoutClock clock = new WorkoutClock();
        clock.sync("rest", true, 30, 10000);
        clock.webExtension(1, 10500);
        assertEquals(70000, clock.sync("rest", true, 30, 10500));
        assertEquals(70000, clock.sync("rest", true, 59, 11000));
        assertEquals(70000, clock.sync("rest", true, 59, 13000));
        assertEquals(135000, clock.sync("rest2", true, 60, 75000));
    }

    @Test public void zeroCannotBeRevivedByLateSamplesOrLateAdd() {
        WorkoutClock clock = new WorkoutClock();
        clock.sync("rest", true, 1, 10000);
        clock.sync("rest", true, 0, 10900);
        assertEquals(0, clock.remaining(10900));
        clock.sync("rest", true, 30, 12000);
        clock.webExtension(1, 12000);
        assertEquals(0, clock.remaining(12000));
    }

    @Test public void elapsedTimeDoesNotRewindWhenWebClockIsSuspended() {
        WorkoutClock clock = new WorkoutClock();
        assertEquals(4000, clock.sync("one", false, 6, 10000));
        clock.sync("rest", true, 30, 11000);
        assertEquals(4000, clock.sync("two", false, 7, 42000));
        assertEquals(4000, clock.sync("two", false, 39, 43000));
        clock.reset();
        assertEquals(44000, clock.sync("new", false, 1, 45000));
    }

    @Test public void doubleTapAndUnchangedWebStepDoNotSaveTwice() {
        int step = workout.observe("squat 1/4");
        assertTrue(workout.accept(step, COMPLETE, false));
        workout.observe("squat 1/4");
        assertFalse(workout.accept(step, COMPLETE, false));
    }

    @Test public void oldNotificationCannotCompleteDifferentExercise() {
        int first = workout.observe("squat 1/4");
        int next = workout.observe("lunge 1/4");
        assertFalse(workout.accept(first, COMPLETE, false));
        assertTrue(workout.accept(next, COMPLETE, false));
    }

    @Test public void restAllowsOnlyAvailableWebControls() {
        int step = workout.observe("rest");
        assertFalse(workout.accept(step, COMPLETE, true));
        assertTrue(workout.accept(step, SKIP, true));
    }

    @Test public void wakeRejectsButtonsFromBeforeSleepAndAllowsFreshOnes() {
        int previous = workout.observe("rest");
        workout.wake();
        int current = workout.observe("rest");
        assertFalse(workout.accept(previous, SKIP, true));
        assertTrue(workout.accept(current, SKIP, true));
    }

    @Test public void wakeDoesNotRepeatUnconfirmedCompletion() {
        int first = workout.observe("set 1");
        assertTrue(workout.accept(first, COMPLETE, false));
        workout.wake();
        assertFalse(workout.accept(workout.observe("set 1"), COMPLETE, false));
        assertTrue(workout.accept(workout.observe("rest"), SKIP, true));
    }

    @Test public void rejectedTapCanBeRetriedOnlyFromRefreshedScreen() {
        int first = workout.observe("rest");
        assertTrue(workout.accept(first, SKIP, true));
        workout.releaseStep();
        assertFalse(workout.accept(first, SKIP, true));
        assertTrue(workout.accept(workout.observe("rest"), SKIP, true));
    }

    @Test public void returningToSameSetAfterLogoutRejectsOldAction() {
        int step = workout.observe("squat 1/4");
        workout.reset();
        assertFalse(workout.accept(step, COMPLETE, false));
        assertNotEquals(step, workout.observe("squat 1/4"));
    }
}
