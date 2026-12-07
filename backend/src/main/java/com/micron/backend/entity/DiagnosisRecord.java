package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Customer Management — Internal Technical Verification & Diagnosis,
 * including the Product Repair Report & QC Verification section.
 */
@Entity
@Table(name = "cm_diagnosis")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DiagnosisRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String jobNo;

    private LocalDate dateReceived;
    private String technician;

    /* Verification parameters */
    private Boolean verSerial;
    private Boolean verInvoice;
    private Boolean verWarranty;
    private Boolean verModel;

    /* Job information */
    private String customerName;
    private String deviceModel;
    private String serial;
    /** In-Warranty / Out-of-Warranty / Other */
    private String warrantyType;

    /* External supply chain & sourcing verification */
    /** WORKSHOP or SUPPLIER */
    private String itemLocation;
    private String supplierName;
    private String sourcingStatus;
    private String supplierPo;
    /** VALID or EXPIRED */
    private String supplierWarranty;
    private String actionPlan;

    @Column(length = 3000) private String problemFound;
    @Column(length = 2000) private String partsRequired;

    /* Commercial authorizations */
    private BigDecimal estCost;
    private LocalDate quoteDate;
    /** Phone / Email / In-Person */
    private String quoteVia;
    private Boolean customerApproved;
    private LocalDate approvalDate;

    /* Post-repair billing & invoice details */
    private String finalInvoice;
    private LocalDate billingDate;
    private BigDecimal partsCost;
    private BigDecimal laborFee;
    @Column(length = 3000) private String workPerformed;

    /* Parts replaced inventory (saved/updated together with this record) */
<<<<<<< HEAD
    /* EAGER for the same reason as IntakeRecord.items — see the note there. */
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
=======
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @JoinColumn(name = "diagnosis_id")
    @Builder.Default
    private List<ReplacedPart> parts = new ArrayList<>();

    /* Quality checklist */
    private Boolean qcDiagnostics;
    private Boolean qcInspection;

    /* Internal approvals & signatures */
    private String techOfficer;
    private LocalDate signOffDate;
    private String accountsDept;
    private LocalDate acctApprovalDate;

    private LocalDateTime createdAt;

    @PrePersist
    void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
