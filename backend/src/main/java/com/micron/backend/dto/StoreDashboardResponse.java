package com.micron.backend.dto;

import com.micron.backend.entity.StockTransaction;
import java.math.BigDecimal;
import java.util.List;

/** Everything the Store dashboard shows: KPI numbers, recent txns, and chart data. */
public record StoreDashboardResponse(
        long totalProducts,
        long totalStockQuantity,
        long lowStockItems,
        long outOfStockItems,
        BigDecimal stockValue,
        long todaysGoodsReceived,
        long todaysGoodsIssued,
        long pendingRequests,
        long pendingTransfers,
        List<StockTransaction> recentTransactions,
        List<MovementPoint> movementGraph,      // last 14 days: in vs out
        List<CategorySlice> categoryChart        // qty by category
) {
    /** One day on the stock-movement graph. */
    public record MovementPoint(String date, long received, long issued) {}
    /** One slice of the category inventory chart. */
    public record CategorySlice(String category, long quantity) {}
}
