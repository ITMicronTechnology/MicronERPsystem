package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/** A competitor bid recorded at tender opening (child of Tender). */
@Entity
@Table(name = "tender_reading")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TenderReading {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String tenderReference;           // tender reference (denormalised for the view)
    private String purchaser;
    private LocalDate closingDate;
    private String itemName;
    @Column(nullable = false) private String companyName;   // bidding company
    private Integer qty;
    private String make;
    private String model;
    @Column(precision = 14, scale = 2) private BigDecimal unitPrice;
    @Column(precision = 14, scale = 2) private BigDecimal vat;
    @Column(precision = 10, scale = 4) private BigDecimal usdRate;
    private String sample;
    @Column(precision = 14, scale = 2) private BigDecimal bidBond;
    private String salesPerson;
}
