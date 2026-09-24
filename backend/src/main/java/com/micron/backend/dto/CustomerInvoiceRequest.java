package com.micron.backend.dto;

import java.time.LocalDate;

/**
 * Create / update body for an invoice reference. Reference information only -
 * there is deliberately nowhere here to send an amount.
 */
public record CustomerInvoiceRequest(
        Long clientId,
        Long orderId,               // optional
        LocalDate invoiceDate,
        String status,              // DRAFT | ISSUED | SENT | CANCELLED
        String documentUrl
) {}
