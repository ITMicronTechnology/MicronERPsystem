package com.micron.backend.dto;

import java.util.List;

/**
 * Log a return, with one row created per serial number.
 *
 * The Return screens let the user type a serial and press Enter to build a
 * numbered list. On submit that whole list arrives here and each serial becomes
 * its own tracked unit in `product_return`, so five units of the same model are
 * five rows that can be repaired and completed independently.
 *
 * When `serials` is empty the return is logged as a single row carrying
 * `quantity` — useful for consumables that have no serial.
 *
 * @param source IT | IT_ADMIN | LOGISTICS | CUSTOMER — which section logged it
 */
public record ReturnBulkRequest(
        String productName,
        String brand,
        String model,
        String itemCode,
        Integer quantity,
        List<String> serials,
        String returnReason,
        String returnDate,
        String productCondition,
        Long customerId,
        String customerText,
        Long orderId,
        String relatedJobNo,
        String source,
        Long assignedToId
) {}
