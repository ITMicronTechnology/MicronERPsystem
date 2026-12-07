package com.micron.backend.dto;

<<<<<<< HEAD
import java.util.List;

/**
 * Create pending warehouse-to-warehouse transfer orders. Send either one item
 * (itemId + quantity) or several in {@code items} - each line becomes its own
 * transfer order with the same route.
 */
=======
/** Create a pending warehouse-to-warehouse transfer order. */
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
public record StockTransferRequest(
        Long itemId,
        Long fromWarehouseId,
        Long toWarehouseId,
        Integer quantity,
        String requestedBy,
<<<<<<< HEAD
        String remarks,
        List<Line> items
) {
    public record Line(Long itemId, Integer quantity, String remarks) {}
}
=======
        String remarks
) {}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
