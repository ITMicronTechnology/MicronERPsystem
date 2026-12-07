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

<<<<<<< HEAD
    /** Phone number for the contact person. Filled on the admin job form. */
    private String contactNo;

    /** "Job level" on the form — High / Medium / Low. */
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Priority priority = Priority.MEDIUM;

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Column(length = 2000, nullable = false)
    private String reportedIssue;

    private String productType;
    private String productName;
<<<<<<< HEAD

    /** How many units the job covers. A serial may be recorded for each. */
    @Builder.Default
    private Integer quantity = 1;

    /** First serial — kept so existing lists, search and exports are unchanged. */
    private String serial;

    /**
     * Every serial on the job, one per line. `quantity` units means up to
     * `quantity` lines here; `serial` above mirrors the first of them.
     */
    @Column(length = 4000)
    private String serials;

=======
    private String serial;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    private String invoice;

    @Enumerated(EnumType.STRING)
    private SupportType supportType;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private JobStatus status = JobStatus.PENDING;

<<<<<<< HEAD
    /** Emergency job taken directly by an IT officer, outside the job portal. */
    @Builder.Default
    private boolean emergency = false;

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
