package com.micron.backend.dto;

import java.util.List;

public record AdminDashboardResponse(
        long totalJobs,
        long pendingJobs,
        long inProgressJobs,
        long completedJobs,
        long employees,
        long customers,
        long items,
        List<EmployeeStat> employeeStats,
        List<JobCardDto> recentJobs
) {
    /** Per-employee monthly performance for the admin dashboard. */
    public record EmployeeStat(Long id, String name, String designation,
                               long completedThisMonth, long pending) {}
}
