package com.micron.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CommissionRequest(
        LocalDate date, String poNumber, String salesPerson, LocalDate beneficiaryDate, String invoiceNo,
        String item, Integer qty, BigDecimal quotedPrice, BigDecimal revisedPrice,
        BigDecimal commissionPerUnit, BigDecimal commission, String paidMethod, LocalDate paymentDate, String reference
) {}
