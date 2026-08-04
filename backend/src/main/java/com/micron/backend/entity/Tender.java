package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "tender")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Tender {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String tenderNo;                  // auto TND-00001

    private LocalDate advertiseDate;
    private LocalDate closingDate;
    private String closingTime;
    private String customer;
    private String salesPerson;
    private String cityLocation;
    private String referenceNo;
    @Column(length = 2000) private String itemDescription;
    private Integer qty;

    @Column(precision = 14, scale = 2) private BigDecimal tenderDocAmount;
    @Column(precision = 14, scale = 2) private BigDecimal bidBondValue;
    private String sample;                    // sample details / Yes-No text
    @Column(precision = 14, scale = 2) private BigDecimal sampleCost;
    private String pca3;
    private String authorization;
    private LocalDate validityUpTo;
    private String preBidMeeting;
    @Builder.Default private boolean preBidMeetingParticipation = false;
    private LocalDate due;

    @Enumerated(EnumType.STRING) @Builder.Default
    private TenderOutcome outcome = TenderOutcome.OPEN;   // Completed Yes/No -> WON/LOST
    private String depositedBy;

    @Column(precision = 14, scale = 2) private BigDecimal totalValueWithoutVat;
    @Column(precision = 14, scale = 2) private BigDecimal totalValueWithVat;
    @Column(length = 1000) private String ifNoReason;      // If no (lost) reason
    @Builder.Default private boolean bidBondLetterSent = false;
    @Builder.Default private boolean commission = false;
    private String complementary;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "tender_id")
    @Builder.Default
    private List<TenderReading> readings = new ArrayList<>();

    private String createdBy;
    private LocalDateTime createdAt;
    @PrePersist void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
