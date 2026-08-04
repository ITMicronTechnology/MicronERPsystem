package com.micron.backend.dto;

import com.micron.backend.entity.StockTransaction;
import java.util.List;

/** Inventory dashboard numbers. */
public record InvOverviewResponse(
        long items,
        long categories,
        long brands,
        long productTypes,
        long warehouses,
        long totalUnits,
        long serialsInStock,
        long lowStockItems,
        List<StockTransaction> recentTransactions
) {}
