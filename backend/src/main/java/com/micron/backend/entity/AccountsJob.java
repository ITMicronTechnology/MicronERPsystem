package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * A job an Admin / System Admin hands to an accounts officer - raise an
 * invoice, follow up a payment, reconcile an account, prepare a report.
 * Assigning it puts it in the officer's "My Jobs" on the Accounts portal.
 */
@Entity
@Table(name = "accounts_job")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AccountsJob {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** ACJ-00001 */
    @Column(unique = true)
    private String jobNo;

    @Column(nullable = false)
    private String title;

    /** INVOICE | PAYMENT_FOLLOW_UP | PAYMENT | RECONCILIATION | STOCK_VALUATION | REPORT | OTHER */
    private String jobType;

    private String customerName;
    /** Invoice / PO / reference the job is about. */
    private String reference;
    @Column(precision = 14, scale = 2) private BigDecimal amount;

    @Column(length = 2000) private String description;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Priority priority = Priority.MEDIUM;

    private LocalDate dueDate;

    @JsonIgnore
    @ManyToOne @JoinColumn(name = "assigned_to")
    private Employee assignedTo;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private ProcurementJobStatus status = ProcurementJobStatus.PENDING;   // PENDING | IN_PROGRESS | COMPLETED | REJECTED

    /** ADMIN | SYSTEM_ADMIN */
    private String source;
    private String requestedByName;
    /** Who gave the job — so completions and rejections can be reported back. */
    private Long requestedById;

    /* ---- the officer's side ---- */
    @Builder.Default private boolean draft = false;
    @Column(length = 2000) private String workNotes;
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
}
