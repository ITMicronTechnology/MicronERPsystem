package com.micron.backend.dto;

import com.micron.backend.entity.TodoItem;
import java.util.List;
import java.util.Map;

/**
<<<<<<< HEAD
 * Employee dashboard: pie chart of the employee's performance over the
 * requested period (completed = green, pending = red), counts, and the todo
 * list. `period` echoes back what the figures were actually built from, so the
 * page can never label a chart with a window it did not ask for.
 */
public record DashboardResponse(
        long jobsCompleted,
        long jobsPending,
        int performancePercent,
        Map<String, Long> pieChart,   // {"completed": n, "pending": m}
        List<TodoItem> todos,
        String period                 // WEEK | MONTH | YEAR | ALL
=======
 * Employee dashboard: pie chart of this month's performance
 * (completed = green, pending = red), counts, and the todo list.
 */
public record DashboardResponse(
        long jobsCompletedThisMonth,
        long jobsPending,
        int performancePercent,
        Map<String, Long> pieChart,   // {"completed": n, "pending": m}
        List<TodoItem> todos
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
) {}
