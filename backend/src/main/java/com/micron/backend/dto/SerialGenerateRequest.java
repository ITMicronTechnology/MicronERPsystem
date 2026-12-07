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
<<<<<<< HEAD
        String reference,
        /* When itemId is empty: any product name. An existing item with this
           name is reused; otherwise a new catalogue item is created from these. */
        String itemName,
        String category,
        String brand,
        String model,
        String supplier,
        /* Sticker the units were generated for - saved on the item so every
           reprint comes out at the same size. */
        String stickerSizeKey,
        Integer stickerWidthMm,
        Integer stickerHeightMm
=======
        String reference
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
) {}
