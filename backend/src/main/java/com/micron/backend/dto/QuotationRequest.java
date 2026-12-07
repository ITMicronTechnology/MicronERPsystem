package com.micron.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

<<<<<<< HEAD
/**
 * Create/update a quotation in any channel. channel = PROMISE|KEY_CUSTOMER|EMAIL_POST.
 * Every printed-letter field is optional: leave it null and the service keeps the
 * house default (18% VAT, 90 days validity, Director signatory, ...).
 */
public record QuotationRequest(
        String channel, String entityCode,
=======
/** Create/update a quotation in any channel. channel = PROMISE|KEY_CUSTOMER|EMAIL_POST. */
public record QuotationRequest(
        String channel,
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        LocalDate enterDate, LocalDate receivedDate, String receivedMode, String enteredBy,
        String contactNo, LocalDate closingDate, String closingTime, String sendingMethod,
        String quotationStatus, Boolean jobComplete,
        String type, String action, String version, String entity, String title,
        String referenceNo, String column1, String column2, String location,
<<<<<<< HEAD
        String customerReference, Long customerId, String customerName, String customerAddress,
        String salesPerson, String contactPerson,
        LocalDate letterDate, String subject,
        String delivery, String validity, String paymentTerms, String warrantyToCustomer,
        BigDecimal vatPercent, String vatNo, String currencyNote,
        String signatoryName, String signatoryTitle, String signatoryContact,
=======
        String customerReference, Long customerId, String customerName,
        String salesPerson, String contactPerson,
        String delivery, String validity, String warrantyToCustomer,
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        LocalDate completedDate, String completedBy, String remark,
        Boolean orderConfirmation, Boolean commission, String complementary,
        List<Line> lines
) {
    public record Line(
<<<<<<< HEAD
            String item, String description, String pageYield, String imageBase64,
            Integer qty, String vendor, String brand, String model, String warranty,
=======
            String item, Integer qty, String vendor, String brand, String model, String warranty,
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            BigDecimal costPrice, BigDecimal quotedPrice, BigDecimal vatPercent
    ) {}
}
