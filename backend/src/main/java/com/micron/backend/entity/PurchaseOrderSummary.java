package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * "Purchase Order Summary" as the business uses it: orders RECEIVED from
 * customers (Order No, Customer, Delivered by). Stock availability and the
 * partially-delivered qty are tracked here as the order is fulfilled.
 */
@Entity
@Table(name = "purchase_order_summary")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PurchaseOrderSummary {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String entity;
    private LocalDate orderReceivedDate;
    private String orderNo;                    // customer's order no
    @ManyToOne @JoinColumn(name = "customer_id")
    private Client customer;
    private String customerName;               // fallback
    private String itemCode;
    @Column(length = 2000) private String itemDescription;
    private Integer qty;

    @Column(precision = 12, scale = 2) private BigDecimal unitPrice;
    @Column(precision = 5, scale = 2)  private BigDecimal vatPercent;
    @Column(precision = 14, scale = 2) private BigDecimal totalPrice;

    private LocalDate deliveryDate;            // promised
    private String warranty;
    private String paymentTerm;
    private String paymentMode;
    private LocalDate due;

    @Enumerated(EnumType.STRING) @Builder.Default
    private PoStatus status = PoStatus.PENDING;

    private String stockAvailability;          // free text / computed hint
    @Builder.Default private Integer partiallyDeliveredQty = 0;
    private LocalDate actualDeliveryDate;      // second "Delivery date" (actual)
    private String deliveryAdviceNo;
    private String invoiceNo;
    private String deliveredBy;

    private String createdBy;
    private LocalDateTime createdAt;
    @PrePersist void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
