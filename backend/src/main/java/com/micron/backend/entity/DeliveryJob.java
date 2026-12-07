package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * A delivery / collection job for the Logistics department.
 *
 * Raised by Admin or System Admin (and by the IT department when a product
 * has to go out for warranty), then assigned to a delivery officer where it
 * appears under "My Jobs". Emergency jobs the officer takes by phone are
 * entered by the officer with source = EMERGENCY.
 */
@Entity
@Table(name = "delivery_job")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DeliveryJob {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String jobNo;              // auto DLV-00001

    /* ---------- job details ---------- */
    @Column(nullable = false)
    private String customerName;

    /**
     * The customer record this job is for, when the name was picked from the
     * customer database rather than typed. Kept alongside customerName so old
     * rows and walk-in jobs still work.
     */
    @JsonIgnore
    @ManyToOne
    @JoinColumn(name = "customer_id")
    private Client client;

    @Column(length = 500)
    private String address;

    @Column(length = 2000)
    private String productDetails;

    @Builder.Default
    private Integer quantity = 1;

    /** One serial per line, up to `quantity` of them. */
    @Column(length = 4000)
    private String serials;

    private String invoice;

    /** The delivery officer this job belongs to. Null while unassigned. */
    @JsonIgnore
    @ManyToOne
    @JoinColumn(name = "delivery_officer_id")
    private Employee deliveryOfficer;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private DeliveryMode deliveryMode = DeliveryMode.VEHICLE;

    /** When the goods left / are due to leave. */
    private LocalDateTime issueDate;

    /** Date the customer has been promised the goods. */
    private java.time.LocalDate expectedDeliveryDate;

    /** Job priority, chosen by the admin raising it. */
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Priority priority = Priority.MEDIUM;

    /**
     * "Delivery officer lock" — once set the assigned officer cannot be
     * changed, and the officer cannot hand the job back. Admin locks a job
     * when one specific officer must do it.
     */
    @Builder.Default
    private boolean officerLocked = false;

    /** When the customer took handover. */
    private LocalDateTime handoverDate;

    private LocalDateTime completedAt;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private DeliveryJobStatus status = DeliveryJobStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private DeliveryJobSource source = DeliveryJobSource.ADMIN;

    /** Name of the admin / IT officer who sent the job through. */
    private String requestedByName;

    /** Employee id of whoever sent it - completions and rejections are reported back to them. */
    private Long requestedById;

    /** Officer's work-in-progress entry, hidden from the queue until submitted. */
    @Builder.Default
    private boolean draft = false;

    /* ---------- delay reasons (tick boxes) ---------- */
    @Builder.Default private boolean delayTraffic = false;
    @Builder.Default private boolean delayVehicleIssue = false;
    @Builder.Default private boolean delayStoresBusy = false;
    @Builder.Default private boolean delayCustomerStaffOff = false;
    @Builder.Default private boolean delaySecurityCheck = false;
    @Builder.Default private boolean delaySupplierUnavailable = false;
    @Builder.Default private boolean delayOther = false;

    /** Free text - required when "Other" is ticked, optional otherwise. */
    @Column(length = 1000)
    private String delayReason;

    /** Mandatory when the officer rejects the job. */
    @Column(length = 1000)
    private String rejectReason;

    private LocalDateTime createdAt;

    @PrePersist
    void pre() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (status == null) status = DeliveryJobStatus.PENDING;
        if (source == null) source = DeliveryJobSource.ADMIN;
    }

    /** Flattened for the JSON payload, like the other customer-linked entities. */
    @Transient
    public Long getCustomerId() { return client != null ? client.getId() : null; }
}
