package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * STOCK_TRANSACTIONS from the ERP diagram - the only way stock changes.
 * Every row records the resulting balance for a full audit trail.
 */
@Entity
@Table(name = "stock_transactions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class StockTransaction {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String txnNo;

    @ManyToOne(optional = false)
    @JoinColumn(name = "item_id")
    private Item item;

    @ManyToOne(optional = false)
    @JoinColumn(name = "warehouse_id")
    private Warehouse warehouse;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TxnType txnType;

    /** Signed for ADJUSTMENT; positive for all other types. */
    @Column(nullable = false)
    private Integer quantity;

    /** Stock level in this warehouse after the transaction. */
    private Integer balanceAfter;

    /** Free reference: GRN no, invoice no, transfer no, count sheet... */
    private String reference;

    private String remarks;

    /** Username that performed the transaction. */
    private String performedBy;

    private LocalDateTime createdAt;

    @PrePersist
    void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
