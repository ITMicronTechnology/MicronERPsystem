package com.micron.backend.dto;

import com.micron.backend.entity.DeliveryAdviceLine;

public record DeliveryAdviceLineDto(
        Long id,
        String itemCode,
        String description,
        String serialNo,
        Integer quantity,
        String warranty,
        String remarks
) {
    public static DeliveryAdviceLineDto of(DeliveryAdviceLine l) {
        return new DeliveryAdviceLineDto(
                l.getId(), l.getItemCode(), l.getDescription(), l.getSerialNo(),
                l.getQuantity(), l.getWarranty(), l.getRemarks());
    }
}