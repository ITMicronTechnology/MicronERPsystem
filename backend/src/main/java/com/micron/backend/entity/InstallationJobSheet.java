package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/** Customer Management — New Installation / Product Repair Job Sheet. */
@Entity
@Table(name = "cm_installation")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InstallationJobSheet {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String jobNo;

    private LocalDate dateIn;
    private LocalTime timeIn;

    /* Customer information */
    @Column(nullable = false) private String company;
    private String contactPerson;
    private String contactNo;
    private String email;

    /* Product information */
    private String productType;
    private String brandModel;
    private String serial;
    private String invoice;
    private String warranty;

    /* Physical condition check */
    private Boolean adapterReceived;
    private Boolean sealsIntact;
    private Boolean visibleDamage;
    private Boolean powersOn;

    /* Accessories */
    private Boolean accPower;
    private Boolean accUsb;
    private Boolean accNetwork;
    private Boolean accToner;
    private Boolean accDriver;
    private Boolean accTray;
    private String damageNotes;

    @Column(length = 3000) private String reportedIssue;
    @Column(length = 3000) private String troubleshooting;
    @Column(length = 3000) private String installDetails;
    @Column(length = 2000) private String remarks;

    /* Customer verification */
    private Boolean cvCondition;
    private Boolean cvResolved;
    private Boolean cvAccessories;
    private Boolean cvInstalled;
    private Boolean cvBenchmark;

    private String customerName;
    private String deliveredBy;

    private LocalDateTime createdAt;

    @PrePersist
    void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
