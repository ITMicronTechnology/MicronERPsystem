package com.micron.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public record InventoryReportResponse(
        long distinctItems, long totalUnits,
        BigDecimal stockValueAtCost, BigDecimal stockValueAtSelling,
        long lowStockCount,
        List<ValuedItem> byItem,   // valuation per item
        List<LowItem> lowStock
) {
    public record ValuedItem(String itemCode, String itemName, long quantity,
                             BigDecimal costValue, BigDecimal sellingValue) {}
    public record LowItem(String itemCode, String itemName, long quantity, Integer reorderLevel) {}
}
