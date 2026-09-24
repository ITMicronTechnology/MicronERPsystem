package com.micron.backend.dto;

import java.util.List;

/** Customer Management dashboard: the KPI tiles, the activity feed and both top-customer boards. */
public record CustomerDashboardResponse(
        long totalCustomers,
        long activeCustomers,
        long inactiveCustomers,
        long newCustomers,              // registered this calendar month
        long keyCustomers,
        long regularCustomers,
        List<ActivityRec> recentActivities,
        List<TopCustomer> topMonthly,   // this calendar month
        List<TopCustomer> topAnnually   // this calendar year
) {
    /** One line of the activity feed - also reused for a customer's timeline. */
    public record ActivityRec(String when, String customerName, String kind, String detail) {}

    /** One row of a top-customers board, ranked by order count then units. */
    public record TopCustomer(Long customerId, String customerName, String company,
                              long orders, long units, String lastOrderDate) {}
}
