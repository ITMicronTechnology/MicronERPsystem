package com.micron.backend.dto;

import com.micron.backend.entity.DeliveryAdvice;
import com.micron.backend.entity.DeliveryAdviceLine;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record DeliveryAdviceDto(
        Long id,
        String adviceNo,
        LocalDate deliveryDate,
        String customerName,
        String address,
        String contactNo,
        String reference,
        String vehicleNo,
        String driverName,
        String preparedBy,
        Long warehouseId,
        String warehouseName,
        String status,
        String remarks,
        LocalDateTime createdAt,
        List<Line> lines
) {
    public record Line(
            Long id,
            String itemCode,
            String description,
            String serialNo,
            Integer quantity,
            String warranty,
            String remarks
    ) {
        public static Line of(DeliveryAdviceLine l) {
            return new Line(l.getId(), l.getItemCode(), l.getDescription(), l.getSerialNo(),
                    l.getQuantity(), l.getWarranty(), l.getRemarks());
        }
    }

    public static DeliveryAdviceDto of(DeliveryAdvice a) {
        return new DeliveryAdviceDto(
                a.getId(),
                a.getAdviceNo(),
                a.getDeliveryDate(),
                a.getCustomerName(),
                a.getAddress(),
                a.getContactNo(),
                a.getReference(),
                a.getVehicleNo(),
                a.getDriverName(),
                a.getPreparedBy(),
                a.getWarehouse() != null ? a.getWarehouse().getId() : null,
                a.getWarehouse() != null ? a.getWarehouse().getWarehouseName() : null,
                a.getStatus() != null ? a.getStatus().name() : null,
                a.getRemarks(),
                a.getCreatedAt(),
                a.getLines() == null ? List.of() :
                        a.getLines().stream().map(Line::of).toList());
    }
}