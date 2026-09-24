package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * STOCK from the ERP diagram: quantity of one item in one warehouse.
 * Never edited directly - changed only through StockTransactions
 * (decision #5: the system fully controls inventory).
 */
@Entity
@Table(name = "stock", uniqueConstraints =
        @UniqueConstraint(columnNames = {"item_id", "warehouse_id"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Stock {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "item_id")
    private Item item;

    @ManyToOne(optional = false)
    @JoinColumn(name = "warehouse_id")
    private Warehouse warehouse;

    @Builder.Default
    @Column(nullable = false)
    private Integer quantity = 0;

    private LocalDateTime updatedAt;

    @PreUpdate @PrePersist
    void touch() { updatedAt = LocalDateTime.now(); }
}
