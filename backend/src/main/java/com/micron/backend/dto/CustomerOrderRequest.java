package com.micron.backend.dto;

import java.time.LocalDate;
import java.util.List;

/** Create / update body for a customer order. Lines replace whatever was there before. */
public record CustomerOrderRequest(
        Long clientId,
        LocalDate orderDate,
        String status,              // NEW | CONFIRMED | PROCESSING | DELIVERED | CANCELLED
        String deliveryStatus,      // PENDING | DISPATCHED | DELIVERED | RETURNED
        Long assignedEmployeeId,
        /** Quotation this order came from. */
        String quotationNo,
        /** Date promised to the customer. */
        LocalDate expectedDeliveryDate,
        /** Warranty offered, e.g. "12 months". */
        String warranty,
        /** Department doing the work: IT | LOGISTICS | PROCUREMENT. */
        String assignedJob,
        String notes,
        List<LineReq> lines
) {
    /** One ordered product. */
    public record LineReq(String productName, Integer quantity, String remarks,
                          /** Warranty on this product, when it differs from the order's. */
                          String warranty) {}
}
