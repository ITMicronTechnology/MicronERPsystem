package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * One product line on the Product Acceptance Form.
 *
 * A single job can come in with several units — three laptops and a printer
 * arrive together under one job number — so the form carries a list rather
 * than the one product/serial pair the record used to hold.
 */
@Entity
@Table(name = "cm_intake_item")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class IntakeItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** What it is — "HP ProBook 450", "Epson L3210". */
    private String itemName;

    /** Serial, model, condition — whatever the desk wrote down. */
    @Column(length = 1000)
    private String details;

    @Builder.Default
    private Integer quantity = 1;

    /** In-Warranty / Out-of-Warranty / period, per line. */
    private String warranty;

    /**
     * One serial per unit on this line, stored one per line of text — six
     * units means up to six entries here. Kept on the line rather than on the
     * record because a job can bring in two different products, each with its
     * own serials.
     */
    @Column(length = 4000)
    private String serials;
}
