package com.micron.backend.dto;

import java.time.LocalDate;

/** Create / update body for a product return. */
public record ProductReturnRequest(
        Long clientId,
        Long orderId,               // optional
        String productName,
        String serial,
        /**
         * One serial per returned unit. When supplied, the register creates one
         * ROW per serial (each with quantity 1) so every unit is tracked on its
         * own, exactly as the IT returns register does. `serial` above is only
         * used when no list is sent.
         */
        java.util.List<String> serials,
        Integer quantity,
        String returnReason,
        LocalDate returnDate,
        String productCondition,    // NEW | USED | DAMAGED | FAULTY
        String status,              // RECEIVED | INSPECTING | APPROVED | REJECTED | COMPLETED
        String replacementStatus,   // NOT_REQUIRED | PENDING | ISSUED
        String relatedJobNo
) {}
