package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * A customer support request / job. Appears in the Job Portal while
 * unassigned, then in an employee's My Jobs queue after Accept.
 */
@Entity
@Table(name = "support_job")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SupportJob {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String jobNo;

    @ManyToOne(optional = false)
    @JoinColumn(name = "customer_id")
    private Client client;

    private String contactPerson;

    @Column(length = 2000, nullable = false)
    private String reportedIssue;

    private String productType;
    private String productName;
    private String serial;
    private String invoice;

    @Enumerated(EnumType.STRING)
    private SupportType supportType;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private JobStatus status = JobStatus.PENDING;

    @ManyToOne
    @JoinColumn(name = "assigned_to")
    private Employee assignedTo;

    private LocalDateTime acceptedAt;
    private LocalDateTime completedAt;
    private LocalDateTime createdAt;

    @PrePersist
    void pre() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (status == null) status = JobStatus.PENDING;
    }
}
