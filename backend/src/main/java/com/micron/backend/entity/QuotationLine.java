package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

/**
 * A quotation line. Carries the sourcing columns the business tracks per item:
 * vendor, brand, model plus cost vs quoted price, from which the line total,
 * VAT and profit margin are computed.
 */
@Entity
@Table(name = "quotation_line")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class QuotationLine {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String item;                     // item / description
<<<<<<< HEAD
    /** Multi-line printed body: "Item: … / Brand: … / Model: …". */
    @Column(length = 1000) private String description;
    /** The bold "Page yield : 1,600 pages" line under the description. */
    private String pageYield;
    /** Product photo rendered inside the description cell (data URL / raw base64). */
    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String imageBase64;

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Builder.Default private Integer qty = 1;
    private String vendor;                    // sourcing vendor
    private String brand;
    private String model;
    private String warranty;                  // Promise: per-line warranty

    @Column(precision = 12, scale = 2) @Builder.Default private BigDecimal costPrice = BigDecimal.ZERO;    // Cost / Unit price
    @Column(precision = 12, scale = 2) @Builder.Default private BigDecimal quotedPrice = BigDecimal.ZERO;  // Quoted price
    @Column(precision = 5,  scale = 2) @Builder.Default private BigDecimal vatPercent = BigDecimal.ZERO;   // VAT %

    /* computed + stored so lists stay cheap */
<<<<<<< HEAD
    @Column(precision = 14, scale = 2) @Builder.Default private BigDecimal totalPrice = BigDecimal.ZERO;   // quoted*qty, VAT excluded
=======
    @Column(precision = 14, scale = 2) @Builder.Default private BigDecimal totalPrice = BigDecimal.ZERO;   // quoted*qty (+vat)
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Column(precision = 14, scale = 2) @Builder.Default private BigDecimal lineMargin = BigDecimal.ZERO;   // (quoted-cost)*qty
}
