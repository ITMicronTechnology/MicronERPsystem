package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "delivery_advice_line")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DeliveryAdviceLine {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String itemCode;
    @Column(nullable = false) private String description;
    private String serialNo;
    @Builder.Default private Integer quantity = 1;
    private String warranty;
    private String remarks;
}
