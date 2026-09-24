package com.micron.backend.dto;

import java.time.LocalDate;

/**
 * Generate {count} serial numbers (with 12-digit barcodes) for an item that
 * arrived without serials. Warranty is derived from warrantyStartDate +
 * warrantyMonths, or given explicitly.
 */
public record SerialGenerateRequest(
        Long itemId,
        Long warehouseId,
        Integer count,
        LocalDate warrantyStartDate,
        Integer warrantyMonths,
        LocalDate warrantyEndDate,
        String reference
) {}
