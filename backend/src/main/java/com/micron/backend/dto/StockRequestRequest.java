package com.micron.backend.dto;

import java.time.LocalDate;

/** Create/update an internal stock request. */
public record StockRequestRequest(
        String requestedBy,
        String department,
        Long itemId,
        Long warehouseId,
        Integer quantity,
        LocalDate neededDate,
        String remarks
) {}
