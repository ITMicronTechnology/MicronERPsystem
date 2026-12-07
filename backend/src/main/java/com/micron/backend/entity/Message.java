package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * One message in a person's inbox. The ERP writes one automatically whenever a
 * job is given to someone (kind JOB) and when a job they sent comes back
 * (kind UPDATE); people can also write to each other directly (kind MESSAGE).
 * Unread messages drive the notification count in every portal's top bar.
 */
@Entity
@Table(name = "app_message")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Message {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false) @JoinColumn(name = "recipient_id")
    private Employee recipient;

    /** Null for messages the system writes on its own. */
    @JsonIgnore
    @ManyToOne @JoinColumn(name = "sender_id")
    private Employee sender;
    private String senderName;

    /** JOB | UPDATE | MESSAGE */
    @Column(length = 16)
    private String kind;

    /** IT | LOGISTICS | PROCUREMENT | ACCOUNTS | GENERAL */
    @Column(length = 24)
    private String module;

    @Column(nullable = false)
    private String subject;

    @Column(length = 4000)
    private String body;

    /** The job / document number this message is about, if any. */
    private String refNo;

    /** Where "Open" takes the recipient, e.g. /accounts/my-jobs. */
    private String link;

    @Column(name = "is_read")
    @Builder.Default
    private boolean read = false;

    private LocalDateTime readAt;
    private LocalDateTime createdAt;

    @PrePersist
    void pre() { if (createdAt == null) createdAt = LocalDateTime.now(); }
}
