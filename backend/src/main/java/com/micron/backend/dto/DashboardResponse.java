package com.micron.backend.dto;

import com.micron.backend.entity.TodoItem;
import java.util.List;
import java.util.Map;

/**
 * Employee dashboard: pie chart of this month's performance
 * (completed = green, pending = red), counts, and the todo list.
 */
public record DashboardResponse(
        long jobsCompletedThisMonth,
        long jobsPending,
        int performancePercent,
        Map<String, Long> pieChart,   // {"completed": n, "pending": m}
        List<TodoItem> todos
) {}
