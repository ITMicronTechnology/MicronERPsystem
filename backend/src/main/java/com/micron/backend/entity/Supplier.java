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
    private Integer warrantyMonths;

    /* Phase 1 additions: dedicated warranty contact + status */
    private String warrantyContactPerson;
    private String warrantyContactNo;
    @Builder.Default
    private String status = "Active";
}
