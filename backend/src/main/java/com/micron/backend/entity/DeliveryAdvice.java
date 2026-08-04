package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A Delivery Advice (a.k.a. delivery note) — the printable document that
 * accompanies goods leaving the store to a customer. Header + lines.
 */
@Entity
@Table(name = "delivery_advice")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DeliveryAdvice {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String adviceNo;                   // auto DA-00001

    private LocalDate deliveryDate;
    private String customerName;
    @Column(length = 1000) private String address;
    private String contactNo;
    private String reference;                  // order no / invoice no
    private String vehicleNo;
    private String driverName;
    private String preparedBy;

    @ManyToOne @JoinColumn(name = "warehouse_id")
    private Warehouse warehouse;

    @Enumerated(EnumType.STRING) @Builder.Default
    private DeliveryStatus status = DeliveryStatus.DRAFT;

    @Column(length = 1000) private String remarks;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "advice_id")
    @Builder.Default
    private List<DeliveryAdviceLine> lines = new ArrayList<>();

    private LocalDateTime createdAt;
    @PrePersist void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
