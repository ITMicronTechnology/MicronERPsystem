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

    /** Pie chart data, monthly performance %, counts and todo list. */
    @GetMapping
    public DashboardResponse myDashboard() {
        return dashboardService.myDashboard();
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
