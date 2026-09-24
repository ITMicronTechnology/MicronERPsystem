package com.micron.backend.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * The window a dashboard's figures are counted over: WEEK, MONTH, YEAR or ALL.
 *
 * Windows are calendar-based -- the start of the current week (Monday), month
 * or year -- rather than "the last 7 / 30 / 365 days", so the figures line up
 * with how the desk reports its month. Shared by the employee dashboard and
 * the admin / IT-admin dashboard so the two can never drift apart.
 */
public final class ReportPeriod {

    private ReportPeriod() {}

    /** WEEK, MONTH, YEAR, or ALL for anything else (including null). */
    public static String normalise(String period) {
        if (period == null) return "ALL";
        String p = period.trim().toUpperCase();
        return switch (p) {
            case "WEEK", "MONTH", "YEAR" -> p;
            default -> "ALL";
        };
    }

    /** Start of the requested window, or null for ALL — meaning "no cut-off". */
    public static LocalDateTime startOf(String period) {
        LocalDate today = LocalDate.now();
        return switch (normalise(period)) {
            case "WEEK" -> today.with(DayOfWeek.MONDAY).atStartOfDay();
            case "MONTH" -> today.withDayOfMonth(1).atStartOfDay();
            case "YEAR" -> today.withDayOfYear(1).atStartOfDay();
            default -> null;
        };
    }
}
