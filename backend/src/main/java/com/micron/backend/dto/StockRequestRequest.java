package com.micron.backend.dto;

import java.time.LocalDate;
<<<<<<< HEAD
import java.util.List;

/**
 * Create/update an internal stock request. Send either one item (itemId +
 * warehouseId + quantity) or several in {@code items} - each line becomes its
 * own request with the same requester, department and needed date.
 */
=======

/** Create/update an internal stock request. */
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
public record StockRequestRequest(
        String requestedBy,
        String department,
        Long itemId,
        Long warehouseId,
        Integer quantity,
        LocalDate neededDate,
<<<<<<< HEAD
        String remarks,
        List<Line> items
) {
    public record Line(Long itemId, Long warehouseId, Integer quantity, String remarks) {}
}
=======
        String remarks
) {}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
