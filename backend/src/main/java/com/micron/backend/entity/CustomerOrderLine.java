package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * One product on a customer order: what was ordered, how many, and any
 * note the customer officer took against that item.
 */
@Entity
@Table(name = "customer_order_line")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CustomerOrderLine {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String productName;
    @Builder.Default private Integer quantity = 1;
    private String remarks;

    /** Warranty on this specific product, when it differs from the order's. */
    private String warranty;
}
