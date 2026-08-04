package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

/** Parts replaced inventory row on the repair report. */
@Entity
@Table(name = "cm_replaced_part")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ReplacedPart {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Part name / description / SKU number */
    private String partName;
    private Integer quantity;
}
