package com.micron.backend.dto;

import com.micron.backend.entity.AuditLog;

import java.util.List;

/** KPI tiles + the trail itself for the "User activity" screens. */
public record AuditSummaryResponse(
        long totalLogins,
        long loginsToday,
        long failedLoginsThisMonth,
        long changesThisMonth,
        List<AuditLog> entries        // newest first, already filtered
) {}
