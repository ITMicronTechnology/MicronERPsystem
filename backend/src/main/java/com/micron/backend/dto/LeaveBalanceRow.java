package com.micron.backend.dto;

import java.util.List;

/**
 * Admin > Leaves "Remaining leaves".
 *
 * Yearly entitlements: casual 7, medical 7, maternity 84, parents 3.
 * Short leave and half days are deducted as fractions of a day, which is why
 * every figure here is a double rather than an int.
 */
public record LeaveBalanceRow(
        Long employeeId,
        String employeeName,
        String department,
        String designation,
        int year,
        List<TypeBalance> balances,
        /** Across the entitled types only. */
        double totalEntitled,
        double totalTaken,
        double totalRemaining,
        double pendingDays,
        /** Short leaves and half days taken this year, counted separately. */
        double shortLeaveDays,
        double halfDayCount
) {
    public record TypeBalance(
            String leaveType,
            double entitled,
            double taken,
            double pending,
            double remaining,
            /** False for SHORT / ANNUAL / NO_PAY, which carry no fixed entitlement. */
            boolean entitlementTracked
    ) {}
}
