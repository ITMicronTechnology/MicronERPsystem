package com.micron.backend.dto;

import java.math.BigDecimal;

/**
 * Record a part used on a ticket. If itemId + warehouseId are given, stock is
 * deducted (txnType OUT) through the inventory engine; otherwise it's logged
 * as a free-text/non-stock part.
 */
public record PartUsedReq(
        Long itemId, Long warehouseId, String description,
        Integer quantity, BigDecimal unitPrice, String serials
) {}
