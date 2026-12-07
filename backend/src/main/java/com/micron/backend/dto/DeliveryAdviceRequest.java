package com.micron.backend.dto;

import java.time.LocalDate;
import java.util.List;

<<<<<<< HEAD
=======
/** Create/update a delivery advice (delivery note) with its lines. */
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
        String status,             // DRAFT | ISSUED | ... (whatever DeliveryStatus has)
        String remarks,
        List<DeliveryAdviceLineRequest> lines
) {}
=======
        String status,
        String remarks,
        List<Line> lines
) {
    public record Line(String itemCode, String description, String serialNo, Integer quantity, String warranty, String remarks) {}
}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
