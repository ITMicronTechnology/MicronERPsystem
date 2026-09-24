package com.micron.backend.dto;

import java.util.List;

/** Everything the shared "My Leaves" page shows for the logged-in employee. */
public record MyLeavesResponse(
        int monthlyEntitlement,      // policy allowance for the current month
        double takenThisMonth,       // approved days falling inside this month
        double remainingThisMonth,   // entitlement - taken (never below zero)
        long pendingCount,
        long approvedCount,
        long rejectedCount,
        List<LeaveDto> leaves        // newest first, all statuses
) {}
