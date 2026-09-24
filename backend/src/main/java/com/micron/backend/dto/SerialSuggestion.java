package com.micron.backend.dto;

/**
 * A serial the store has issued out, offered as you type on the admin job
 * form. Picking one fills in the product details, so the officer never
 * re-types what the store already recorded.
 */
public record SerialSuggestion(
        String serial,
        Long itemId,
        String itemCode,
        String productName,
        String brand,
        String category,
        /** New / Returned — goes into the job's "product type" box. */
        String productType,
        String modelNo,
        String invoice,
        String warehouseName,
        /** IN_STOCK | OUT | SOLD | IN_SERVICE | RETURNED — OUT and SOLD left the store. */
        String serialStatus,
        String warrantyEndDate,
        /** The customer the unit went to, when the store recorded one. */
        String customerName
) {}
