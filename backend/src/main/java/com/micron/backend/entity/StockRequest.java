package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * An internal request for stock raised by a department/user. The store keeper
 * approves and issues it (which creates an OUT transaction). "Pending Requests"
 * on the dashboard counts these while still PENDING.
 */
@Entity
@Table(name = "stock_request")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class StockRequest {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String requestNo;                 // auto REQ-00001

    private String requestedBy;
    private String department;

    @ManyToOne(optional = false) @JoinColumn(name = "item_id")
    private Item item;

    @ManyToOne @JoinColumn(name = "warehouse_id")
    private Warehouse warehouse;

    @Column(nullable = false)
    private Integer quantity;

    private LocalDate neededDate;

    @Enumerated(EnumType.STRING) @Builder.Default
    private RequestStatus status = RequestStatus.PENDING;

    @Column(length = 1000) private String remarks;

    private String decidedBy;
    private LocalDateTime decidedAt;

    private LocalDateTime createdAt;
    @PrePersist void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
