package com.micron.backend.dto;

import java.time.LocalDate;
import java.util.List;

/** Create/update a delivery advice (delivery note) with its lines. */
public record DeliveryAdviceRequest(
        LocalDate deliveryDate,
        String customerName,
        String address,
        String contactNo,
        String reference,
        String vehicleNo,
        String driverName,
        String preparedBy,
        Long warehouseId,
        String status,
        String remarks,
        List<Line> lines
) {
    public record Line(String itemCode, String description, String serialNo, Integer quantity, String warranty, String remarks) {}
}
