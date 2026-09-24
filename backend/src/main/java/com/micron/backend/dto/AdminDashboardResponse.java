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
        List<JobCardDto> recentJobs,
        /** Newest completed jobs, closed-date first. */
        List<JobCardDto> recentCompleted,
        /** Last 6 calendar months: jobs raised vs jobs closed. */
        List<MonthPoint> monthlyGraph,
        String period                 // WEEK | MONTH | YEAR | ALL
) {
    /**
     * Per-employee performance over the requested period.
     *
     * `department` is the employee's department name, so a console that runs
     * one team (IT Admin) can show only its own people without needing a
     * second endpoint. Null when the employee has no department set.
     */
    public record EmployeeStat(Long id, String name, String designation, String department,
                               /** Ready-to-use data URL, or null when no photo is on file. */
                               String image,
                               long completed, long pending) {}

    /** One column on the six-month trend chart. */
    public record MonthPoint(String month, long raised, long completed) {}
}
