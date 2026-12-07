package com.micron.backend.dto;

import java.util.List;

/**
 * Create pending warehouse-to-warehouse transfer orders. Send either one item
 * (itemId + quantity) or several in {@code items} - each line becomes its own
 * transfer order with the same route.
 */
public record StockTransferRequest(
        Long itemId,
        Long fromWarehouseId,
        Long toWarehouseId,
        Integer quantity,
        String requestedBy,
        String remarks,
        List<Line> items
) {
    public record Line(Long itemId, Integer quantity, String remarks) {}
}
