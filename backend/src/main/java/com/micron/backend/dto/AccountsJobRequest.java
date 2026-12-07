package com.micron.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Create / update an accounts job. Every field is optional on an update. The
 * admin sends the first block; the officer sends the second from My Jobs.
 */
public record AccountsJobRequest(
        /* admin */
        String title,
        String jobType,
        String customerName,
        String reference,
        BigDecimal amount,
        String description,
        String priority,            // HIGH | MEDIUM | LOW
        LocalDate dueDate,
        Long assignEmployeeId,
        String source,              // ADMIN | SYSTEM_ADMIN
        /* officer */
        String status,              // PENDING | IN_PROGRESS | COMPLETED
        Boolean draft,
        String workNotes,
        String completionNotes
) {}
