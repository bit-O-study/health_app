package app.helssu.twa;

import org.junit.Test;
import static org.junit.Assert.assertEquals;

public class WorkoutCardTest {
    @Test public void expandedDetailsSeparateGoalAndSetWithoutBlankRows() {
        assertEquals("85kg × 5회\n1/5세트", WorkoutCard.details("85kg × 5회", "세트 1/5", false, true));
        assertEquals("85kg × 5회\n다음 2/5세트", WorkoutCard.details("85kg × 5회", "세트 2/5", true, true));
        assertEquals("워밍업", WorkoutCard.details("", "워밍업", false, true));
        assertEquals("10회", WorkoutCard.details("10회", "", false, true));
    }

    @Test public void nowBarKeepsTimerReadableBeforeLongExerciseName() {
        assertEquals("29:52  ·  벤치프레스", WorkoutCard.title("벤치프레스", 1792999, false));
        assertEquals("1:01:02  ·  인클라인 덤벨 프레스", WorkoutCard.title("인클라인 덤벨 프레스", 3662000, false));
        assertEquals("00:01  ·  스쿼트", WorkoutCard.title("스쿼트", 1, true));
        assertEquals("00:00  ·  스쿼트", WorkoutCard.title("스쿼트", 0, true));
        assertEquals("스쿼트", WorkoutCard.title("스쿼트", -1, false));
    }

    @Test public void cardSeparatesGoalFromSetWithoutLosingUnknownLabels() {
        assertEquals("85kg × 5회  ·  1/5세트", WorkoutCard.details("85kg × 5회", "세트 1/5", false));
        assertEquals("다음 2/5세트", WorkoutCard.details("", "세트 2/5", true));
        assertEquals("워밍업", WorkoutCard.details("", "워밍업", false));
    }
    @Test public void widgetSegmentsTrackCompletedSetsIncludingTheNextRestTarget() {
        assertEquals(4, WorkoutCard.totalSets("세트 3/4"));
        assertEquals(2, WorkoutCard.completedSets("세트 3/4"));
        assertEquals(0, WorkoutCard.totalSets("5/4"));
        assertEquals(0, WorkoutCard.completedSets("1/3"));
    }

    @Test public void widgetOffersTheSameFiveDurationsAsWeb() {
        int[] expected = {30, 60, 90, 120, 180};
        for (int i = 0; i < expected.length; i++) assertEquals(expected[i], WorkoutCard.preset(i));
    }
    @Test public void countsOnlyFinishedSets() {
        assertEquals(25, WorkoutCard.progress("세트 2/4", false, 0, 0));
        assertEquals(0, WorkoutCard.progress("1 / 3", false, 0, 0));
        assertEquals(-1, WorkoutCard.progress("운동", false, 0, 0));
        assertEquals(-1, WorkoutCard.progress("1/0", false, 0, 0));
    }

    @Test public void remainingRestDoesNotExceedFullBar() {
        assertEquals(100, WorkoutCard.progress("", true, 91000, 90000));
        assertEquals(50, WorkoutCard.progress("", true, 45000, 90000));
        assertEquals(0, WorkoutCard.progress("", true, 0, 90000));
    }

    @Test public void restPickerPreservesFiveChoicesWithinBounds() {
        assertEquals("1:30", WorkoutCard.duration(90));
        assertEquals("0:30", WorkoutCard.duration(30));
        assertEquals(0, WorkoutCard.adjacent(30, -1));
        assertEquals(120, WorkoutCard.adjacent(90, 1));
        assertEquals(120, WorkoutCard.adjacent(180, -1));
        assertEquals(0, WorkoutCard.adjacent(180, 1));
    }
}
