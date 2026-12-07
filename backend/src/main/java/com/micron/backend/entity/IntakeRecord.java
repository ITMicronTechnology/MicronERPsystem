package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
<<<<<<< HEAD
import java.util.ArrayList;
import java.util.List;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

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

<<<<<<< HEAD
    /* Product lines — one job can bring in several units at once. The single
       productType/brandModel/serial above are kept for the older records and
       are filled from the first line when a form is saved. */
    /* EAGER on purpose: open-in-view is off, so the session is closed by the
       time Jackson serialises the record. A lazy list throws
       LazyInitializationException at that point. The list is a handful of rows
       per job, so fetching it with the record costs nothing. */
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JoinColumn(name = "intake_id")
    @Builder.Default
    private List<IntakeItem> items = new ArrayList<>();

    /* Signatures taken when the unit is handed IN */
    private String collectedBy;
    private String customerSign;
    private String authorizedBy;

    /* ---- handed back OUT: delivery, feedback and the second set of signatures
       ---- filled in when the unit goes back to the customer, so they stay
       empty until then. */
    private LocalDate deliveryDate;
    private LocalTime deliveryTime;

    @Column(length = 3000)
    private String deliveryDetails;

    @Column(length = 3000)
    private String customerFeedback;

    private String deliveryCustomerSign;
    private String deliveryCollectedBy;
    private String deliveryAuthorizedBy;
=======
    private String collectedBy;
    private String customerSign;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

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
