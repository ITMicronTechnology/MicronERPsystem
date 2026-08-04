package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/** Customer Management — Product Acceptance Form (Intake). */
@Entity
@Table(name = "cm_intake")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class IntakeRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String jobNo;

    private LocalDate dateIn;
    private LocalTime timeIn;

    /* Customer information */
    @Column(nullable = false) private String customerName;
    private String company;
    @Column(nullable = false) private String contactNo;
    private String email;

    /* Product information */
    private String productType;
    private String brandModel;
    private String serial;
    private String invoice;
    /** In-Warranty / Out-of-Warranty / Other */
    private String warranty;

    @Column(length = 3000)
    private String reportedIssue;

    /* Physical condition check (Y/N) */
    private Boolean adapterReceived;
    private Boolean sealsIntact;
    private Boolean visibleDamage;
    private Boolean powersOn;

    /* Accessories */
    private Boolean accPower;
    private Boolean accUsb;
    private Boolean accNetwork;
    private Boolean accDriver;
    private Boolean accTray;
    private Boolean accOther;
    private String damageNotes;

    private String collectedBy;
    private String customerSign;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private IntakeStage stage = IntakeStage.INTAKE;

    private LocalDateTime createdAt;

    @PrePersist
    void pre() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (stage == null) stage = IntakeStage.INTAKE;
    }
}
