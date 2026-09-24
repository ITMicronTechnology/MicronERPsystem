package com.micron.backend.dto;

/** Create a pending warehouse-to-warehouse transfer order. */
public record StockTransferRequest(
        Long itemId,
        Long fromWarehouseId,
        Long toWarehouseId,
        Integer quantity,
        String requestedBy,
        String remarks
) {}
