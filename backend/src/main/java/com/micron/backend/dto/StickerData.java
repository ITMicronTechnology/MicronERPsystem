package com.micron.backend.dto;

import java.time.LocalDate;

/** Everything needed to render a printable barcode sticker for one unit. */
public record StickerData(
        Long serialId,
        String serialNo,
        String barcode,          // 12 digits
        String itemCode,
        String itemName,
        String category,
        String brand,
        String model,
        String supplier,
        String status,
        LocalDate warrantyStartDate,
        LocalDate warrantyEndDate,
        String warehouse
) {}
