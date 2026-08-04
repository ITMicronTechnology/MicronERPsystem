package com.micron.backend.dto;

import java.math.BigDecimal;

/** Update ticket working fields (diagnosis / summary / charges / priority / assignee). */
public record TicketUpdateReq(
        String diagnosis, String workSummary,
        BigDecimal labourCharge, String priority, Long assignToId
) {}
