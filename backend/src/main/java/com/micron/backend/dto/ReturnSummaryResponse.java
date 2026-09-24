package com.micron.backend.dto;

/** Counters behind the three Return tabs. */
public record ReturnSummaryResponse(
        long repairPending,
        long inProgress,
        long completed,
        long unassigned,
        long total
) {}
