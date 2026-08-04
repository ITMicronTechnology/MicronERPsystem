package com.micron.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Create/update a quotation in any channel. channel = PROMISE|KEY_CUSTOMER|EMAIL_POST. */
public record QuotationRequest(
        String channel,
        LocalDate enterDate, LocalDate receivedDate, String receivedMode, String enteredBy,
        String contactNo, LocalDate closingDate, String closingTime, String sendingMethod,
        String quotationStatus, Boolean jobComplete,
        String type, String action, String version, String entity, String title,
        String referenceNo, String column1, String column2, String location,
        String customerReference, Long customerId, String customerName,
        String salesPerson, String contactPerson,
        String delivery, String validity, String warrantyToCustomer,
        LocalDate completedDate, String completedBy, String remark,
        Boolean orderConfirmation, Boolean commission, String complementary,
        List<Line> lines
) {
    public record Line(
            String item, Integer qty, String vendor, String brand, String model, String warranty,
            BigDecimal costPrice, BigDecimal quotedPrice, BigDecimal vatPercent
    ) {}
}
