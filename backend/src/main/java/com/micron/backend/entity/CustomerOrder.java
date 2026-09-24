package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * An order placed by a customer. Raised by Admin / System Admin from the
 * Customer Management module and optionally handed to an employee to work.
 * The ordered products live on the lines; the order itself carries no money,
 * pricing stays with the quotation register.
 */
@Entity
@Table(name = "customer_order")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CustomerOrder {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String orderNo;                    // auto ORD-00001

    /** Flattened to customerId / customerName below, to keep the payload flat. */
    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "customer_id")
    private Client client;

    private LocalDate orderDate;

    /** The quotation this order came from, e.g. QUO-00042. */
    private String quotationNo;

    /** Date the customer has been promised the goods. */
    private LocalDate expectedDeliveryDate;

    /** Warranty offered on this order, e.g. "12 months". */
    private String warranty;

    /** Which department is doing the work: IT, Logistics or Procurement. */
    @Enumerated(EnumType.STRING)
    private AssignedJob assignedJob;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private OrderStatus status = OrderStatus.NEW;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private OrderDeliveryStatus deliveryStatus = OrderDeliveryStatus.PENDING;

    /** Employee handling the order. Null while unassigned. */
    @ManyToOne
    @JoinColumn(name = "assigned_to")
    private Employee assignedTo;

    @Column(length = 1000)
    private String notes;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "order_id")
    @Builder.Default
    private List<CustomerOrderLine> lines = new ArrayList<>();

    private LocalDateTime createdAt;

    @Transient
    public Long getCustomerId() { return client != null ? client.getId() : null; }

    @Transient
    public String getCustomerName() { return client != null ? client.getCustomerName() : null; }

    @Transient
    public String getCustomerCompany() { return client != null ? client.getCompany() : null; }

    @PrePersist
    void pre() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (status == null) status = OrderStatus.NEW;
        if (deliveryStatus == null) deliveryStatus = OrderDeliveryStatus.PENDING;
    }
}
