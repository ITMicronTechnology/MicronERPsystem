package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * One entry in a customer's communication history - an email, a phone call, a
 * follow-up, a complaint, a note or a reminder. Together these build the
 * activity timeline shown on the customer profile.
 */
@Entity
@Table(name = "customer_communication")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CustomerCommunication {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Flattened to customerId / customerName below, to keep the payload flat. */
    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "customer_id")
    private Client client;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private CommunicationType type = CommunicationType.NOTE;

    private String subject;

    @Column(length = 2000)
    private String details;

    /** When the contact actually happened - defaults to now. */
    private LocalDateTime communicatedOn;

    /** Customer officer who made or took the contact. */
    private String handledBy;

    /** Set on follow-ups and reminders so they can be chased. */
    private LocalDate followUpDate;

    private LocalDateTime createdAt;

    @Transient
    public Long getCustomerId() { return client != null ? client.getId() : null; }

    @Transient
    public String getCustomerName() { return client != null ? client.getCustomerName() : null; }

    @PrePersist
    void pre() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (communicatedOn == null) communicatedOn = createdAt;
        if (type == null) type = CommunicationType.NOTE;
    }
}
