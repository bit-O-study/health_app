package app.helssu.twa;

import static app.helssu.twa.WorkoutScreen.*;
import static org.junit.Assert.assertEquals;
import org.junit.Test;

public class WorkoutScreenTest {
    @Test public void backUsesHistoryOnlyOnVisibleWebScreen() {
        assertEquals(true, WEB.useWebBack(true));
        assertEquals(false, WEB.useWebBack(false));
        assertEquals(false, HIDDEN.useWebBack(true));
    }

    @Test public void onlyUnlockReturnsToWeb() {
        assertEquals(HIDDEN, select(false, false));
        assertEquals(HIDDEN, select(false, true));
        assertEquals(HIDDEN, select(true, true));
        assertEquals(WEB, select(true, false));
    }
}
