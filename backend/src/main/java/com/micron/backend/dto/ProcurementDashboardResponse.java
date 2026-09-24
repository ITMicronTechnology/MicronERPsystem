package com.micron.backend.dto;

import com.micron.backend.entity.StockTransaction;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Procurement landing page: the pending-quotation counters and worklist, the
 * tender / bond headlines, plus a READ-ONLY stock section (current positions
 * and the last 50 stock movements) sourced from the Inventory module.
 */
public record ProcurementDashboardResponse(
        long pendingQuotations,
        long quotationsThisMonth,
        long wonThisMonth,
        long lostThisMonth,
        long totalTenders,
        long openTenders,
        long activeBonds,
        List<QuotationSummary> pendingList,
        List<ItemStockSummary> stock,
        List<StockTransaction> stockHistory
) {
    /** One row of the "pending quotations" worklist. */
    public record QuotationSummary(
            Long id, String quotationNo, String ourReference, String customerName,
            String subject, LocalDate closingDate, String quotationStatus, BigDecimal grandTotal
    ) {}
}
