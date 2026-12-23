package app.helssu.twa;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class WorkoutCard {
    private static final Pattern SET = Pattern.compile("(\\d{1,3})\\s*/\\s*(\\d{1,3})");
    private static final int[] PRESETS = {30, 60, 90, 120, 180};

    static int preset(int index) { return PRESETS[index]; }

    static String title(String name, long millis, boolean rest) {
        if (millis < 0) return name;
        long seconds = (millis + (rest ? 999 : 0)) / 1000;
        long minutes = seconds / 60;
        String hours = minutes >= 60 ? minutes / 60 + ":" : "";
        return hours + twoDigits(minutes % 60) + ":" + twoDigits(seconds % 60) + "  ·  " + name;
    }

    private static String twoDigits(long value) {
        return (value < 10 ? "0" : "") + value;
    }

    static String details(String goal, String set, boolean rest) {
        return details(goal, set, rest, false);
    }

    static String details(String goal, String set, boolean rest, boolean expanded) {
        String label = set.replaceFirst("^세트\\s*(\\d+\\s*/\\s*\\d+)$", "$1세트");
        if (label.isEmpty()) return goal;
        return (goal.isEmpty() ? "" : goal + (expanded ? "\n" : "  ·  ")) + (rest ? "다음 " : "") + label;
    }

    static int adjacent(int seconds, int direction) {
        for (int i = 0; i < PRESETS.length; i++) {
            int next = i + direction;
            if (PRESETS[i] == seconds && next >= 0 && next < PRESETS.length) return PRESETS[next];
        }
        return 0;
    }

    static String duration(int seconds) {
        return seconds / 60 + ":" + (seconds % 60 < 10 ? "0" : "") + seconds % 60;
    }

    static int progress(String set, boolean rest, long leftMs, long durationMs) {
        if (rest) {
            if (durationMs <= 0) return -1;
            return (int) Math.min(100, (leftMs * 100 + durationMs - 1) / durationMs);
        }
        int total = totalSets(set);
        return total == 0 ? -1 : completedSets(set) * 100 / total;
    }

    static int totalSets(String set) {
        Matcher parts = SET.matcher(set);
        if (!parts.find()) return 0;
        int current = Integer.parseInt(parts.group(1));
        int total = Integer.parseInt(parts.group(2));
        return current < 1 || current > total ? 0 : total;
    }

    static int completedSets(String set) {
        Matcher parts = SET.matcher(set);
        if (!parts.find()) return -1;
        int current = Integer.parseInt(parts.group(1));
        int total = Integer.parseInt(parts.group(2));
        if (current < 1 || current > total) return -1;
        return current - 1;
    }
}
