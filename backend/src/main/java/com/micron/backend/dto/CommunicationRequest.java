package com.micron.backend.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** One logged contact with a customer - email, call, follow-up, complaint, note or reminder. */
public record CommunicationRequest(
        Long clientId,
        String type,                // EMAIL | PHONE_CALL | FOLLOW_UP | COMPLAINT | NOTE | REMINDER
        String subject,
        String details,
        LocalDateTime communicatedOn,   // defaults to now
        String handledBy,
        LocalDate followUpDate
) {}
