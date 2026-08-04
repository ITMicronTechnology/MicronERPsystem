package com.micron.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record TenderReadingRequest(
        String tenderReference, String purchaser, LocalDate closingDate, String itemName,
        String companyName, Integer qty, String make, String model,
        BigDecimal unitPrice, BigDecimal vat, BigDecimal usdRate, String sample,
        BigDecimal bidBond, String salesPerson
) {}
