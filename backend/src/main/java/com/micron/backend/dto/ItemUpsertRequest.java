package com.micron.backend.dto;

import java.math.BigDecimal;

/**
 * Item create/update request, shared by two callers:
 *
 *  1. Admin Inventory page  - links the catalog by id (categoryId / brandId /
 *     typeId), the original Phase 2 behaviour.
 *  2. Store > Stock page    - sends the category / brand / productType as the
 *     plain text chosen in the dropdown, plus the office barcode fields.
 *
 * Both shapes are accepted. Ids win when both are supplied; the service
 * resolves the text form to a catalog row (creating it when new) so the two
 * modules stay in sync and the admin pages keep showing everything the Stock
 * page adds.
 *
 * `sourceType` is intentionally a String rather than the SourceType enum: the
 * Stock form leaves it blank when the user does not pick one, and an empty
 * string cannot be deserialized into an enum (that would fail the whole
 * request). The service parses it leniently instead.
 */
public record ItemUpsertRequest(
        String name,

        /* --- catalog by id (admin inventory page) --- */
        Long categoryId,
        Long brandId,
        Long typeId,

        /* --- catalog by name (store stock page) --- */
        String category,
        String brand,
        String productType,

        /* --- identification --- */
        String itemCode,
        String serial,

        /* --- details --- */
        String modelNo,
        String description,
        Integer warrantyYears,
        Integer warrantyMonths,
        BigDecimal costPrice,
        BigDecimal sellingPrice,
        Integer reorderLevel,
        String status,
        String sourceType,
        Long supplierId,
        String sourceName,
        String emi,
        String invoice,

        /* --- office internal barcode / asset sticker --- */
        String officeSerialNo,
        String barcodeFormat,
        String stickerSizeKey,
        Integer stickerWidthMm,
        Integer stickerHeightMm
) {}
