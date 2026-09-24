package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/** Customer Management — Product Delivery & Customer Acceptance Form. */
@Entity
@Table(name = "cm_delivery")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DeliveryRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String jobNo;

    private LocalDate deliveryDate;
    private LocalTime deliveryTime;

    /* Service completion status (Micron) */
    private Boolean scRepair;
    private Boolean scTested;
    private Boolean scDelivered;

    /* Customer verification */
    private Boolean cvCondition;
    private Boolean cvResolved;
    private Boolean cvAccessories;
    private Boolean cvBenchmark;

    @Column(length = 2000)
    private String remarks;

    private String customerName;
    private String deliveredBy;
    private String customerSign;
    private String employeeSign;

    private LocalDateTime createdAt;

    @PrePersist
    void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
