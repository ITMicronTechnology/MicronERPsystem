package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

/** Phase 1: configurable roles table (replaces the old ADMIN/EMPLOYEE enum). */
@Entity
@Table(name = "roles")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Role {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String roleName;          // SYSTEM_ADMIN, ADMIN, IT, SALES, ACCOUNTS, PROCUREMENT, LOGISTICS

    private String description;

    @Builder.Default
    private String status = "Active";
}
