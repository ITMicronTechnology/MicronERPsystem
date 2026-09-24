package com.micron.backend.dto;

import com.micron.backend.entity.Client;
import com.micron.backend.entity.CustomerOrder;
import com.micron.backend.entity.ProductReturn;

import java.util.List;

/**
 * Every Customer Management report in one round trip: the headline counts plus
 * the list behind each of them, so the reports page can switch tabs without
 * going back to the server.
 */
public record CustomerReportsResponse(
        long totalCustomers,
        long newCustomers,
        long activeCustomers,
        long inactiveCustomers,
        long keyCustomers,
        long regularCustomers,
        long totalOrders,
        long deliveredOrders,
        long cancelledOrders,
        long totalReturns,
        List<Client> customers,                 // Customer List
        List<Client> newCustomerList,           // New Customers (this month)
        List<Client> activeCustomerList,
        List<Client> inactiveCustomerList,
        List<Client> keyCustomerList,
        List<Client> regularCustomerList,
        List<CustomerDashboardResponse.TopCustomer> topMonthly,
        List<CustomerDashboardResponse.TopCustomer> topAnnually,
        List<CustomerOrder> orderHistory,       // Customer Order History
        List<CustomerOrder> deliveryHistory,    // orders that have left PENDING
        List<ProductReturn> returnHistory
) {}
