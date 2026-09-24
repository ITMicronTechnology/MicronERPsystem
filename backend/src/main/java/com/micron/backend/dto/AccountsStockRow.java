package com.micron.backend.dto;

import java.math.BigDecimal;

/**
 * One row on the Accounts > Stock screen: an item's quantity in one store,
 * flattened with everything the Accounts officer needs to filter, search,
 * export to CSV and open in the details pop-up.
 *
 * Read-only by design — Accounts looks at stock, it never changes it.
 */
public record AccountsStockRow(
        Long stockId,
        Long itemId,
        String itemCode,
        String itemName,
        String brand,
        String category,
        String productType,
        String modelNo,
        String serial,
        String description,
        Long warehouseId,
        String warehouseName,
        Integer quantity,
        Integer reorderLevel,
        boolean lowStock,
        BigDecimal costPrice,
        BigDecimal sellingPrice,
        /** quantity x costPrice — what the stock on hand is worth. */
        BigDecimal stockValue,
        String supplierName,
        /** Last time this item/store quantity changed, ISO date-time or null. */
        String updatedAt,
        /** When the item was first created, ISO date-time or null. */
        String createdAt
) {}
