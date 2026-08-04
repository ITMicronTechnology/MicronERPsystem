package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

/** PRODUCT_TYPES from the ERP diagram (e.g. Laptop, Printer, CCTV). */
@Entity
@Table(name = "product_types")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProductType {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String typeName;

    private String description;

    @Builder.Default
    private String status = "Active";
}
