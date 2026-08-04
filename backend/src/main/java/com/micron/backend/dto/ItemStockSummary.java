package com.micron.backend.dto;

import java.util.List;

/** Stock position of one item across all warehouses. */
public record ItemStockSummary(
        Long itemId,
        String itemCode,
        String itemName,
        String category,
        String brand,
        Integer reorderLevel,
        int totalQuantity,
        boolean lowStock,
        List<WarehouseQty> byWarehouse
) {
    public record WarehouseQty(Long warehouseId, String warehouseName, int quantity) {}
}
