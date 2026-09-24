package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "commission")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Commission {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String commissionNo;               // auto CMS-00001

    private LocalDate date;
    private String poNumber;
    private String salesPerson;
    private LocalDate beneficiaryDate;
    private String invoiceNo;
    private String item;
    private Integer qty;

    @Column(precision = 14, scale = 2) private BigDecimal quotedPrice;
    @Column(precision = 14, scale = 2) private BigDecimal revisedPrice;
    @Column(precision = 14, scale = 2) private BigDecimal commissionPerUnit;
    @Column(precision = 14, scale = 2) private BigDecimal commission;
    private String paidMethod;
    private LocalDate paymentDate;             // null = pending
    private String reference;

    private String createdBy;
    private LocalDateTime createdAt;
    @PrePersist void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
