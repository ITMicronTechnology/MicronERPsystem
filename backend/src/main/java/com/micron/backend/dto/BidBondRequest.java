package com.micron.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record BidBondRequest(
        LocalDate bondDate, String beneficiary, String item, String bondReference, String company,
        String bondType, BigDecimal amount, BigDecimal bondCharges, LocalDate expiryDate,
        String status, String bondAccount
) {}
