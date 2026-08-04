package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

/** PRODUCT_CATEGORIES from the ERP diagram. */
@Entity
@Table(name = "product_categories")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProductCategory {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String categoryName;

    private String description;

    @Builder.Default
    private String status = "Active";
}
