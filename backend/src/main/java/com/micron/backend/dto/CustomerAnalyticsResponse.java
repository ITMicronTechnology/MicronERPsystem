package com.micron.backend.dto;

import java.util.List;

/**
 * Admin > Customer Analytics.
 *
 * Everything is scoped to the month the admin picks, so "this month versus
 * last month" is a single dropdown change.
 */
public record CustomerAnalyticsResponse(
        /** The month being shown, as yyyy-MM. */
        String month,
        long ordersInMonth,
        long newCustomersInMonth,
        long activeCustomersInMonth,
        long unitsInMonth,

        /** Products ordered in the month, biggest first. */
        List<ProductCount> monthProducts,
        /** The five that move fastest. */
        List<ProductCount> fastMoving,
        /** The five that move slowest — still ordered, but rarely. */
        List<ProductCount> lowestMoving,
        /** Customers ranked by orders in the month. */
        List<CustomerCount> topCustomers,
        /** Customers split by how much they interact with us. */
        List<CustomerCount> highInteractive,
        List<CustomerCount> lowInteractive
) {
    public record ProductCount(String productName, long orders, long units) {}

    public record CustomerCount(
            Long customerId,
            String customerName,
            String company,
            long orders,
            long units,
            /** orders + invoices + returns + logged communications. */
            long interactions,
            String lastOrderDate
    ) {}
}
