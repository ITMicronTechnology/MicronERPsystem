package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * A job an Admin / System Admin hands to a procurement officer - prepare a
 * quotation, work a tender, source an item, follow up a purchase order.
 * Assigning it puts it in the officer's "My Jobs" on the procurement portal,
 * where they record their work, save it as a draft and mark it completed.
 */
@Entity
@Table(name = "procurement_job")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProcurementJob {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** PRJ-00001 */
    @Column(unique = true)
    private String jobNo;

    /* ---- what the admin asked for ---- */
    @Column(nullable = false)
    private String title;

    /** QUOTATION | KEY_CUSTOMER_QUOTATION | EMAIL_POST_QUOTATION | TENDER | PURCHASE_ORDER | BID_BOND | SOURCING | OTHER */
    private String jobType;

    private String customerName;

    @JsonIgnore
    @ManyToOne @JoinColumn(name = "customer_id")
    private Client client;

    @Column(length = 2000) private String description;
    /** Items / specification the officer has to source or quote. */
    @Column(length = 2000) private String itemDetails;
    private Integer quantity;
    /** Customer's own reference (letter, tender or PO number). */
    private String customerReference;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Priority priority = Priority.MEDIUM;

    private LocalDate dueDate;

    @JsonIgnore
    @ManyToOne @JoinColumn(name = "assigned_to")
    private Employee assignedTo;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private ProcurementJobStatus status = ProcurementJobStatus.PENDING;

    /** ADMIN | SYSTEM_ADMIN */
    private String source;
    private String requestedByName;

    /* ---- the officer's side ---- */
    @Builder.Default private boolean draft = false;
    @Column(length = 2000) private String workNotes;
    private String supplierName;
    @Column(precision = 14, scale = 2) private BigDecimal quotedAmount;
    /** Quotation / tender / PO number the work produced. */
    private String linkedReference;
    @Column(length = 2000) private String completionNotes;
    @Column(length = 1000) private String rejectReason;

    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private LocalDateTime updatedAt;
    private LocalDateTime createdAt;

    @PrePersist
    void pre() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (status == null) status = ProcurementJobStatus.PENDING;
        if (priority == null) priority = Priority.MEDIUM;
        updatedAt = createdAt;
    }

    @PreUpdate
    void touch() { updatedAt = LocalDateTime.now(); }

    @Transient
    public Long getCustomerId() { return client != null ? client.getId() : null; }
}
