package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

/** BRANDS from the ERP diagram. */
@Entity
@Table(name = "brands")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Brand {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String brandName;

    private String description;

    @Builder.Default
    private String status = "Active";
}
