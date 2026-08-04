package com.micron.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record TenderRequest(
        LocalDate advertiseDate, LocalDate closingDate, String closingTime, String customer,
        String salesPerson, String cityLocation, String referenceNo, String itemDescription, Integer qty,
        BigDecimal tenderDocAmount, BigDecimal bidBondValue, String sample, BigDecimal sampleCost,
        String pca3, String authorization, LocalDate validityUpTo, String preBidMeeting,
        Boolean preBidMeetingParticipation, LocalDate due, String outcome, String depositedBy,
        BigDecimal totalValueWithoutVat, BigDecimal totalValueWithVat, String ifNoReason,
        Boolean bidBondLetterSent, Boolean commission, String complementary
) {}
