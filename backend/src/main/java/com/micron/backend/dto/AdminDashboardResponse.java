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
<<<<<<< HEAD
        List<JobCardDto> recentJobs,
        /** Newest completed jobs, closed-date first. */
        List<JobCardDto> recentCompleted,
        /** Last 6 calendar months: jobs raised vs jobs closed. */
        List<MonthPoint> monthlyGraph,
        String period,                // WEEK | MONTH | YEAR | ALL
        /** Procurement-department jobs - live queue, not windowed (same as the IT totals). */
        DeptSummary procurement,
        /** Newest procurement jobs, open and closed. */
        List<ProcurementJobDto> recentProcurementJobs,
        /** Logistic-department (delivery) jobs - live queue, not windowed. */
        DeptSummary logistics,
        /** Newest delivery jobs, open and closed. */
        List<DeliveryJobDto> recentDeliveryJobs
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
                               long completed, long pending,
                               /** Procurement and logistics jobs over the same window - kept apart so the IT Admin console can ignore them. */
                               long procurementCompleted, long procurementPending,
                               long logisticsCompleted, long logisticsPending) {}

    /** Live counts for one department's job queue. overdue = open and past its due / expected date. */
    public record DeptSummary(long total, long pending, long inProgress, long completed,
                              long rejected, long overdue, long unassigned, long drafts) {}

    /** One column on the six-month trend chart. */
    public record MonthPoint(String month, long raised, long completed) {}
=======
        List<JobCardDto> recentJobs
) {
    /** Per-employee monthly performance for the admin dashboard. */
    public record EmployeeStat(Long id, String name, String designation,
                               long completedThisMonth, long pending) {}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}
