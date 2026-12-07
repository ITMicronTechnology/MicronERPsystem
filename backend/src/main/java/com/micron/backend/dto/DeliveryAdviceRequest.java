package com.micron.backend.dto;

import java.time.LocalDate;
import java.util.List;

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
        String status,             // DRAFT | ISSUED | ... (whatever DeliveryStatus has)
        String remarks,
        List<DeliveryAdviceLineRequest> lines
) {}