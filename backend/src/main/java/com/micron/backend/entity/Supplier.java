package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "supplier")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Supplier {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Phase 1 addition: short unique supplier code, e.g. SUP-001 */
    @Column(unique = true)
    private String supplierCode;

    @Column(nullable = false) private String supplierName;
    private String contactPerson;
    private String phone;
    private String mobile;
    private String email;
    private String address;
<<<<<<< HEAD

    /** VAT registration number. */
    private String vatNo;

    /** Business registration number. */
    private String brNo;

    /** Where goods are collected from / delivered to. */
    @Column(length = 500) private String storeAddress;

    /** Registered / correspondence office. */
    @Column(length = 500) private String officeAddress;

    /**
     * DEPRECATED: warranty was removed from the supplier form on request.
     * Item warranty is tracked on the item itself, not the supplier. The
     * column stays so historic data survives.
     */
    @Deprecated private Integer warrantyMonths;

    /** DEPRECATED with warrantyMonths above — no longer on the form. */
    @Deprecated private String warrantyContactPerson;
    @Deprecated private String warrantyContactNo;
=======
    private Integer warrantyMonths;

    /* Phase 1 additions: dedicated warranty contact + status */
    private String warrantyContactPerson;
    private String warrantyContactNo;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Builder.Default
    private String status = "Active";
}
