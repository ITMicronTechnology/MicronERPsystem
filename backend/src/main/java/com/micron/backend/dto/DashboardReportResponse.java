package com.micron.backend.dto;

import java.math.BigDecimal;

/** One-shot executive rollup across every module. */
public record DashboardReportResponse(
        // sales
        BigDecimal totalInvoiced, BigDecimal totalReceivable,
        // inventory
        long totalUnits, BigDecimal stockValueAtCost, long lowStockCount,
        // procurement
        long openPurchaseOrders,
        // service
        long openTickets, long openWarrantyClaims,
        // returns
        long postedReturns, BigDecimal salesReturnValue
) {}
