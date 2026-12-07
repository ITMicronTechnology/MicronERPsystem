package com.micron.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Create / update a procurement job. Every field is optional on an update -
 * only what is sent is changed. The admin sends the first block; the officer
 * sends the second from My Jobs (draft, notes, status).
 */
public record ProcurementJobRequest(
        /* admin */
        String title,
        String jobType,
        Long customerId,
        String customerName,
        String description,
        String itemDetails,
        Integer quantity,
        String customerReference,
        String priority,            // HIGH | MEDIUM | LOW
        LocalDate dueDate,
        Long assignEmployeeId,
        String source,              // ADMIN | SYSTEM_ADMIN
        /* officer */
        String status,              // PENDING | IN_PROGRESS | COMPLETED
        Boolean draft,
        String workNotes,
        String supplierName,
        BigDecimal quotedAmount,
        String linkedReference,
        String completionNotes
) {}
