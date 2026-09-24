package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "bid_bond")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class BidBond {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String bondNo;                    // auto BND-00001

    private LocalDate bondDate;                // Date
    private String beneficiary;               // Customer / Beneficiary
    private String item;
    private String bondReference;
    private String company;                   // issuing bank / company
    private String bondType;
    @Column(precision = 14, scale = 2) private BigDecimal amount;
    @Column(precision = 14, scale = 2) private BigDecimal bondCharges;
    private LocalDate expiryDate;

    @Enumerated(EnumType.STRING) @Builder.Default
    private BondStatus status = BondStatus.ACTIVE;
    private String bondAccount;

    /* "Age" is derived (today - bondDate) at read time, not stored. */

    private String createdBy;
    private LocalDateTime createdAt;
    @PrePersist void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
