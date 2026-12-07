package com.micron.backend.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Create/update an internal stock request. Send either one item (itemId +
 * warehouseId + quantity) or several in {@code items} - each line becomes its
 * own request with the same requester, department and needed date.
 */
public record StockRequestRequest(
        String requestedBy,
        String department,
        Long itemId,
        Long warehouseId,
        Integer quantity,
        LocalDate neededDate,
        String remarks,
        List<Line> items
) {
    public record Line(Long itemId, Long warehouseId, Integer quantity, String remarks) {}
}
