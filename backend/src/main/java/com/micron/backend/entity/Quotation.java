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
<<<<<<< HEAD
    private String quotationNo;              // auto QUO-00001 (internal register number)

    /**
     * Letter reference printed top-right of the quotation, format
     * {@code MTH/YY/MM/DD-NN} (e.g. MTH/26/07/31-06). Auto generated from
     * {@link #entityCode} + {@link #letterDate}; NN is a per-day sequence.
     */
    @Column(unique = true)
    private String ourReference;

    /** Letterhead entity the reference is issued under: MT or MTH. */
    @Builder.Default private String entityCode = "MTH";
=======
    private String quotationNo;              // auto QUO-00001 (a.k.a. "our reference")
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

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
<<<<<<< HEAD
    /** DRAFT | SENT | PENDING | WON | LOST | CANCELLED - free text column, normalised upper case on save. */
    @Builder.Default private String quotationStatus = "DRAFT";
=======
    private String quotationStatus;          // Draft / Sent / Won / Lost ...
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
    /** Customer's own reference, printed as "Ref No: DHQC/PROC/2026/STY/16". */
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    private String customerReference;        // Customer references
    @ManyToOne @JoinColumn(name = "customer_id")
    private Client customer;                 // linked client (optional)
    private String customerName;             // free-text fallback
<<<<<<< HEAD
    /** Multi-line address block printed above the salutation. */
    @Column(length = 500) private String customerAddress;
    private String salesPerson;              // Sales person
    private String contactPerson;            // Key Customer: Contact person

    /* ---- printed letter ---- */
    private LocalDate letterDate;            // printed as "31st July 2026"
    private String subject;                  // printed as "Quotation for <subject>"

    /* ---- terms ---- */
    @Builder.Default private String delivery = "within 1 week from the date of purchase order";
    @Builder.Default private String validity = "90 Days";
    @Builder.Default private String paymentTerms = "30 days credit";
    @Builder.Default private String warrantyToCustomer = "1 year warranty for manufacture's defects only";

    /* ---- statutory / footer text ---- */
    @Column(precision = 5, scale = 2) @Builder.Default private BigDecimal vatPercent = new BigDecimal("18.00");
    @Builder.Default private String vatNo = "103047234 - 7000";
    @Column(length = 500) @Builder.Default
    private String currencyNote = "**Prices are subjected to foreign currency (USD) appreciation more than 10%**";

    /* ---- signatory block ---- */
    @Builder.Default private String signatoryName = "Chaminda Niroshana";
    @Builder.Default private String signatoryTitle = "Director";
    @Builder.Default private String signatoryContact = "0777 188 378";

    /* ---- money (totals roll up from lines) ---- */
    @Column(precision = 14, scale = 2) @Builder.Default private BigDecimal subTotal = BigDecimal.ZERO;
=======
    private String salesPerson;              // Sales person
    private String contactPerson;            // Key Customer: Contact person

    /* ---- terms ---- */
    private String delivery;                 // Delivery
    private String validity;                 // Validity
    private String warrantyToCustomer;       // Warranty to customer

    /* ---- money (totals roll up from lines) ---- */
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
    @PrePersist void pre() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (quotationStatus == null || quotationStatus.isBlank()) quotationStatus = "DRAFT";
        if (entityCode == null || entityCode.isBlank()) entityCode = "MTH";
    }
=======
    @PrePersist void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}
