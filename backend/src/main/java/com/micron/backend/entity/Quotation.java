package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Unified quotation register covering the three sales channels described by the
 * business: PROMISE (procurement sourcing register), KEY_CUSTOMER and
 * EMAIL_POST. A single table with a `channel` discriminator holds them all;
 * channel-specific columns are simply left null when they don't apply.
 */
@Entity
@Table(name = "quotation")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Quotation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String quotationNo;              // auto QUO-00001 (a.k.a. "our reference")

    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private QuoteChannel channel;            // PROMISE | KEY_CUSTOMER | EMAIL_POST

    /* ---- receipt / workflow ---- */
    private LocalDate enterDate;             // Promise: Enter Date
    private LocalDate receivedDate;          // Key Customer / Email&Post: Received date
    private String receivedMode;             // Email&Post: Received mode
    private String enteredBy;                // Entered by / uploaded by
    private String contactNo;                // Email&Post: Contact No
    private LocalDate closingDate;           // Closing date
    private String closingTime;              // Promise / Email&Post: closing time
    private String sendingMethod;            // Email&Post: Sending method
    private String quotationStatus;          // Draft / Sent / Won / Lost ...
    private boolean jobComplete;             // Promise: is job complete

    /* ---- Promise workflow-only columns ---- */
    private String type;                     // Promise: Type
    private String action;                   // Promise: Action
    private String version;                  // Promise: Version
    private String entity;                   // Promise: Entity
    private String title;                    // Promise: Title
    private String referenceNo;              // Promise: Reference No
    private String column1;                  // Promise: Column 1
    private String column2;                  // Promise: Column 2
    private String location;                 // Promise: Location

    /* ---- customer ---- */
    private String customerReference;        // Customer references
    @ManyToOne @JoinColumn(name = "customer_id")
    private Client customer;                 // linked client (optional)
    private String customerName;             // free-text fallback
    private String salesPerson;              // Sales person
    private String contactPerson;            // Key Customer: Contact person

    /* ---- terms ---- */
    private String delivery;                 // Delivery
    private String validity;                 // Validity
    private String warrantyToCustomer;       // Warranty to customer

    /* ---- money (totals roll up from lines) ---- */
    @Column(precision = 14, scale = 2) @Builder.Default private BigDecimal totalCost = BigDecimal.ZERO;
    @Column(precision = 14, scale = 2) @Builder.Default private BigDecimal totalQuoted = BigDecimal.ZERO;
    @Column(precision = 14, scale = 2) @Builder.Default private BigDecimal totalVat = BigDecimal.ZERO;
    @Column(precision = 14, scale = 2) @Builder.Default private BigDecimal grandTotal = BigDecimal.ZERO;
    @Column(precision = 14, scale = 2) @Builder.Default private BigDecimal profitMargin = BigDecimal.ZERO;

    /* ---- completion ---- */
    private LocalDate completedDate;
    private String completedBy;
    @Column(length = 1000) private String remark;
    @Builder.Default private boolean orderConfirmation = false;   // Order Confirmation Yes/No

    /* ---- Email&Post extras ---- */
    @Builder.Default private boolean commission = false;          // Commission Yes/No
    private String complementary;                                 // Complementary

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "quotation_id")
    @Builder.Default
    private List<QuotationLine> lines = new ArrayList<>();

    private LocalDateTime createdAt;
    @PrePersist void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
