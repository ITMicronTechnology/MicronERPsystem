package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "item")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Item {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Auto-generated unique code ITM-0001... (backfilled for old rows) */
    @Column(unique = true)
    private String itemCode;

    /** Legacy free-text fields kept for the employee Product page. */
    private String category;
    private String brand;

    /* Phase 2 catalog relations */
    @ManyToOne @JoinColumn(name = "category_id")
    private ProductCategory categoryRef;

    @ManyToOne @JoinColumn(name = "brand_id")
    private Brand brandRef;

    @ManyToOne @JoinColumn(name = "product_type_id")
    private ProductType typeRef;
    @Column(nullable = false) private String name;
    private Integer warrantyYears;
    private Integer warrantyMonths;
    @Column(unique = true) private String serial;
    private String emi;
    private String invoice;
    private String modelNo;
    @Column(length = 1000) private String description;

    /** New or Returned */
    private String productType;

    /** How many units received in this entry */
    @Builder.Default
    private Integer quantity = 1;

    /** Where the product came from: SUPPLIER, CUSTOMER, THIRD_PARTY */
    @Enumerated(EnumType.STRING)
    private SourceType sourceType;

    /** Supplier link, only when sourceType = SUPPLIER */
    @ManyToOne @JoinColumn(name = "supplier_id")
    private Supplier supplier;

    /** Free-text source name (customer or 3rd party name) */
    private String sourceName;

    /** Invoice section lock - once locked the invoice fields cannot be edited */
    @Builder.Default
    private boolean invoiceLocked = false;

    /* Phase 2 pricing & control */
    @Column(precision = 12, scale = 2) private java.math.BigDecimal costPrice;
    @Column(precision = 12, scale = 2) private java.math.BigDecimal sellingPrice;

    /** Alert threshold: total stock at or below this = low stock. */
    private Integer reorderLevel;

    @Builder.Default
    private String status = "Active";

    private LocalDateTime createdAt;

    /* =====================================================================
     * Office internal barcode / asset sticker  (Stock module)
     *
     * These are for internal asset identification only - they are unrelated
     * to the manufacturer serial in `serial` above. The office serial is the
     * value encoded into the barcode printed on the asset sticker.
     * ===================================================================== */

    /** 12-digit internal asset number (YYMMDD + 6-digit sequence). Unique. */
    @Column(unique = true, length = 32)
    private String officeSerialNo;

    /** Barcode symbology used on the sticker. CODE128 by default. */
    @Builder.Default
    @Column(length = 16)
    private String barcodeFormat = "CODE128";

    /** Preset key of the chosen sticker size, e.g. "30x15" or "custom". */
    @Column(length = 16)
    private String stickerSizeKey;

    /** Resolved sticker dimensions in millimetres (set for presets and custom). */
    private Integer stickerWidthMm;
    private Integer stickerHeightMm;

    @PrePersist
    void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
