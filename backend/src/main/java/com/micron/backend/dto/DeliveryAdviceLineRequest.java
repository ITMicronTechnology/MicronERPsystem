package com.micron.backend.dto;

public record DeliveryAdviceLineRequest(
        Long id,
        String itemCode,
        String description,
        String serialNo,
        Integer quantity,
        String warranty,
        String remarks
) {}