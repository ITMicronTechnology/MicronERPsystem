package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * Phase 1: CLIENTS (upgraded from the old Customer entity).
 * NOTE: physically still stored in the `customer` table so the existing
 * support_job foreign key keeps working — the table rename happens in a
 * later cleanup phase. JSON field names for the original columns are
 * unchanged so existing screens keep working.
 */
@Entity
@Table(name = "customer")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Client {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Contact person / client display name (existing column) */
    @Column(nullable = false) private String customerName;
    private String company;
    @Column(nullable = false) private String contactNo;
    private String email;

    /* Phase 1 additions (CLIENTS in the diagram) */
    private String mobile;
    private String address;
    private String city;
    /** Corporate / Individual */
    private String clientType;
    @Builder.Default
    private String status = "Active";

    private LocalDateTime registeredDate;

    @PrePersist
    void pre() {
        if (registeredDate == null) registeredDate = LocalDateTime.now();
        if (status == null) status = "Active";
    }
}
