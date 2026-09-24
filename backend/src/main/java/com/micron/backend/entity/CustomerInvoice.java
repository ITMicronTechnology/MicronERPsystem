package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

/**
 * Invoice REFERENCE information only. The business keeps the invoice numbers,
 * dates and the document link here so a customer's paperwork can be found from
 * their profile - deliberately no amounts, totals, tax or balances live on this
 * entity, financial values stay out of the Customer Management module.
 */
@Entity
@Table(name = "customer_invoice")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CustomerInvoice {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String invoiceNo;                  // auto INV-00001

    private LocalDate invoiceDate;

    /** Flattened to customerId / customerName below, to keep the payload flat. */
    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "customer_id")
    private Client client;

    /** The order this invoice was raised against. Optional. */
    @JsonIgnore
    @ManyToOne
    @JoinColumn(name = "order_id")
    private CustomerOrder order;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private InvoiceStatus status = InvoiceStatus.DRAFT;

    /** Where the stored PDF lives, for View / Download. */
    private String documentUrl;

    @Transient
    public Long getCustomerId() { return client != null ? client.getId() : null; }

    @Transient
    public String getCustomerName() { return client != null ? client.getCustomerName() : null; }

    @Transient
    public Long getOrderId() { return order != null ? order.getId() : null; }

    @Transient
    public String getOrderNo() { return order != null ? order.getOrderNo() : null; }

    @PrePersist
    void pre() {
        if (status == null) status = InvoiceStatus.DRAFT;
    }
}
