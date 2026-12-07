package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
<<<<<<< HEAD
import java.time.LocalDate;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import java.time.LocalDateTime;

/**
 * Phase 1: CLIENTS (upgraded from the old Customer entity).
 * NOTE: physically still stored in the `customer` table so the existing
 * support_job foreign key keeps working — the table rename happens in a
 * later cleanup phase. JSON field names for the original columns are
 * unchanged so existing screens keep working.
 */
@Entity
@Table(name = "customer")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Client {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

<<<<<<< HEAD
    /** Phase 2 addition: short unique customer code, auto CUS-00001 */
    @Column(unique = true)
    private String customerCode;

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    /** Contact person / client display name (existing column) */
    @Column(nullable = false) private String customerName;
    private String company;
    @Column(nullable = false) private String contactNo;
    private String email;

    /* Phase 1 additions (CLIENTS in the diagram) */
    private String mobile;
    private String address;
    private String city;
<<<<<<< HEAD
    /**
     * Corporate / Individual.
     * DEPRECATED: dropped from the Customers screen on request. The column
     * stays so historic rows keep their value and nothing breaks; nothing
     * writes to it any more.
     */
    @Deprecated
    private String clientType;

    /** Customer priority shown on the register — High / Medium / Low. */
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Priority priority = Priority.MEDIUM;
=======
    /** Corporate / Individual */
    private String clientType;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Builder.Default
    private String status = "Active";

    private LocalDateTime registeredDate;

<<<<<<< HEAD
    /* Phase 2 additions (Customer Management module) */

    /** Named person the customer officer actually deals with. */
    private String contactPerson;

    @Column(length = 500) private String billingAddress;
    @Column(length = 500) private String deliveryAddress;

    /** Tax / VAT registration number printed on paperwork. */
    private String taxVatNo;

    @Column(length = 1000) private String notes;

    /** Key account or ordinary walk-in trade - drives the dashboard split. */
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private CustomerType customerType = CustomerType.REGULAR;

    /** Customer officer who owns this account. */
    private String assignedOfficer;

    /** Date of the newest order, refreshed whenever an order is saved. */
    private LocalDate lastOrderDate;

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @PrePersist
    void pre() {
        if (registeredDate == null) registeredDate = LocalDateTime.now();
        if (status == null) status = "Active";
<<<<<<< HEAD
        if (customerType == null) customerType = CustomerType.REGULAR;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    }
}
