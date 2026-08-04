package com.micron.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PurchaseOrderSummaryRequest(
        String entity, LocalDate orderReceivedDate, String orderNo, Long customerId, String customerName,
        String itemCode, String itemDescription, Integer qty, BigDecimal unitPrice, BigDecimal vatPercent,
        BigDecimal totalPrice, LocalDate deliveryDate, String warranty, String paymentTerm, String paymentMode,
        LocalDate due, String status, String stockAvailability, Integer partiallyDeliveredQty,
        LocalDate actualDeliveryDate, String deliveryAdviceNo, String invoiceNo, String deliveredBy
) {}
