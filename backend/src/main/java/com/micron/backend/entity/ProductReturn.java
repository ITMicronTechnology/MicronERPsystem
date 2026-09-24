package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * A product sent back by a customer. Recorded by the customer officer against
 * the customer (and the original order where known); relatedJobNo lets the IT
 * portal tie the return to the repair job raised for it.
 */
@Entity
@Table(name = "product_return")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProductReturn {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String returnNo;                   // auto RET-00001

    /** Flattened to customerId / customerName below, to keep the payload flat. */
    /**
     * Optional. The Customer Management screens always set it, but IT and
     * Logistics often receive a unit back before anyone knows which customer
     * account it belongs to — `customerText` carries the name in that case.
     */
    @JsonIgnore
    @ManyToOne
    @JoinColumn(name = "customer_id")
    private Client client;

    /** Free-text customer/company when no customer record is linked. */
    private String customerText;

    /** The order the product came from. Optional. */
    @JsonIgnore
    @ManyToOne
    @JoinColumn(name = "order_id")
    private CustomerOrder order;

    private String productName;
    private String serial;
    private String brand;
    private String model;
    private String itemCode;

    /**
     * Always 1 for units created from a serial list — each serial becomes its
     * own row so every unit is tracked separately. Stays >1 only for returns
     * logged without serials.
     */
    @Builder.Default
    private Integer quantity = 1;

    /* ==================== repair workflow ====================
     * REPAIR_PENDING -> IN_PROGRESS (findings can be saved as a draft any
     * number of times) -> COMPLETED. These are the three tabs on the Return
     * screens in the IT, IT Admin and Logistics portals.
     * ========================================================= */

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private RepairStage repairStage = RepairStage.REPAIR_PENDING;

    /** Which section logged the return. */
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private ReturnSource source = ReturnSource.IT;

    /** IT technician the IT Admin assigned this unit to. */
    @ManyToOne
    @JoinColumn(name = "assigned_to")
    private Employee assignedTo;

    @Column(length = 2000) private String diagnosis;
    @Column(length = 2000) private String repairNotes;
    @Column(length = 1000) private String partsUsed;

    /** True while the technician's findings are still a work-in-progress draft. */
    @Builder.Default
    private boolean draft = false;

    private LocalDateTime repairStartedAt;
    private LocalDateTime repairCompletedAt;

    /** Who pressed "Complete repair". */
    private String completedByName;

    /** Groups the rows created together from one serial list. */
    private String batchNo;

    @Column(length = 1000, nullable = false)
    private String returnReason;

    private LocalDate returnDate;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private ProductCondition productCondition = ProductCondition.USED;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private ReturnStatus status = ReturnStatus.RECEIVED;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private ReplacementStatus replacementStatus = ReplacementStatus.NOT_REQUIRED;

    /** Repair job this return became, so IT and the customer officer see the same thing. */
    private String relatedJobNo;

    private LocalDateTime createdAt;

    @Transient
    public Long getCustomerId() { return client != null ? client.getId() : null; }

    /** The linked customer's name, falling back to the typed-in text. */
    @Transient
    public String getCustomerName() {
        return client != null ? client.getCustomerName() : customerText;
    }

    @Transient
    public Long getAssignedToId() { return assignedTo != null ? assignedTo.getId() : null; }

    @Transient
    public String getAssignedToName() { return assignedTo != null ? assignedTo.getFullName() : null; }

    @Transient
    public Long getOrderId() { return order != null ? order.getId() : null; }

    @Transient
    public String getOrderNo() { return order != null ? order.getOrderNo() : null; }

    @PrePersist
    void pre() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (status == null) status = ReturnStatus.RECEIVED;
        if (replacementStatus == null) replacementStatus = ReplacementStatus.NOT_REQUIRED;
        if (repairStage == null) repairStage = RepairStage.REPAIR_PENDING;
        if (source == null) source = ReturnSource.IT;
    }
}
