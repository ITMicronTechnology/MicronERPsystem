package com.micron.backend.controller;

import com.micron.backend.dto.DashboardResponse;
import com.micron.backend.entity.TodoItem;
import com.micron.backend.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    /**
     * Pie chart data, performance %, counts and todo list.
     *
     * @param period WEEK, MONTH, YEAR or ALL (default) — anything else is
     *               treated as ALL rather than rejected, so an old client
     *               keeps working.
     */
    @GetMapping
    public DashboardResponse myDashboard(
            @RequestParam(required = false, defaultValue = "ALL") String period) {
        return dashboardService.myDashboard(period);
    }

    @PostMapping("/todos")
    public TodoItem addTodo(@RequestBody Map<String, String> body) {
        return dashboardService.addTodo(body.get("text"));
    }

    @PatchMapping("/todos/{id}/toggle")
    public TodoItem toggleTodo(@PathVariable Long id) {
        return dashboardService.toggleTodo(id);
    }

    @DeleteMapping("/todos/{id}")
    public void deleteTodo(@PathVariable Long id) {
        dashboardService.deleteTodo(id);
    }
}
