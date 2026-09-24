package com.micron.backend.dto;

import java.util.List;

/** KPI tiles + request list for the Admin / System Admin "Leaves" page. */
public record AdminLeavesResponse(
        long pending,
        long approvedThisMonth,
        long rejectedThisMonth,
        long onLeaveToday,
        List<LeaveDto> onLeaveTodayList,
        List<LeaveDto> leaves            // newest first, already filtered by q/status
) {}
