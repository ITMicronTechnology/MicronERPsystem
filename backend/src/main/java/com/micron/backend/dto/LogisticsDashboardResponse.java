package com.micron.backend.dto;

import com.micron.backend.entity.TodoItem;

import java.util.List;

/** Everything the Logistics dashboard renders. */
public record LogisticsDashboardResponse(
        long pendingDeliveries,
        long completedDeliveries,
        long latePendingDeliveries,      // pending past the warn threshold
        long todayCompleted,
        long todayPending,
        /** Always all-time: it drives the live red badge on "My Jobs", which
         *  must not change when the dashboard's period filter moves. */
        long newFromAdminOrIt,
        List<DeliveryJobDto> pendingList,   // ageing cards, worst first
        List<TodoItem> todos,
        List<MonthPoint> monthlyGraph,      // last 6 months: completed vs pending
        String period                       // WEEK | MONTH | YEAR | ALL
) {
    /** One month on the completed-vs-pending graph. */
    public record MonthPoint(String month, long completed, long pending) {}
}
