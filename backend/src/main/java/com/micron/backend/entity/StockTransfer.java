package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * A warehouse-to-warehouse transfer order. Unlike the immediate /transfer
 * endpoint, this can sit PENDING (dashboard counts pending transfers) and is
 * only applied to stock when COMPLETED, at which point a TRANSFER_OUT /
 * TRANSFER_IN transaction pair is recorded.
 */
@Entity
@Table(name = "stock_transfer")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class StockTransfer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String transferNo;                // auto TRF-00001

    @ManyToOne(optional = false) @JoinColumn(name = "item_id")
    private Item item;

    @ManyToOne(optional = false) @JoinColumn(name = "from_warehouse_id")
    private Warehouse fromWarehouse;

    @ManyToOne(optional = false) @JoinColumn(name = "to_warehouse_id")
    private Warehouse toWarehouse;

    @Column(nullable = false)
    private Integer quantity;

    @Enumerated(EnumType.STRING) @Builder.Default
    private TransferStatus status = TransferStatus.PENDING;

    private String requestedBy;
    @Column(length = 1000) private String remarks;

    private LocalDateTime completedAt;
    private String completedBy;

    private LocalDateTime createdAt;
    @PrePersist void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
