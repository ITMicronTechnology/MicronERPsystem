package com.micron.backend.dto;

import com.micron.backend.entity.SourceType;

/** Product page: section to add products with serials, qty and invoice lock. */
public record AddItemRequest(
        String category,
        String brand,
        String name,
        Integer warrantyYears,
        Integer warrantyMonths,
        String serial,
        String emi,
        String invoice,
        String modelNo,
        String description,
        String productType,      // New / Returned
        Integer quantity,
        SourceType sourceType,   // SUPPLIER / CUSTOMER / THIRD_PARTY
        Long supplierId,         // only when sourceType = SUPPLIER
        String sourceName,
        Boolean lockInvoice
) {}
