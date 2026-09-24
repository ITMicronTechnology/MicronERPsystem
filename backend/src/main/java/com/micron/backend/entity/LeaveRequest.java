package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

/**
 * One leave application. Raised by any employee from their portal's
 * "My Leaves" page; only ADMIN / SYSTEM_ADMIN can approve or reject it, and
 * whoever decided is recorded so the requester can see who actioned it.
 */
@Entity
@Table(name = "leave_request")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LeaveRequest {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Serialised through LeaveDto instead, to keep the payload flat. */
    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LeaveType leaveType;

    @Column(nullable = false)
    private LocalDate fromDate;

    @Column(nullable = false)
    private LocalDate toDate;

    /** A half day is always a single date (fromDate == toDate) and counts as 0.5. */
    @Builder.Default
    private boolean halfDay = false;

    @Column(length = 1000, nullable = false)
    private String reason;

    /** Phone / email the employee can be reached on while away. */
    private String contactDuringLeave;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private LeaveStatus status = LeaveStatus.PENDING;

    /** Admin / system admin who approved or rejected. Null while pending. */
    @JsonIgnore
    @ManyToOne
    @JoinColumn(name = "decided_by")
    private Employee decidedBy;

    /** Kept alongside decidedBy so the name survives even if that account goes. */
    private String decidedByName;

    private LocalDateTime decidedAt;

    @Column(length = 1000)
    private String decisionRemarks;

    private LocalDateTime createdAt;

    /** Number of leave days claimed: 0.5 for a half day, otherwise inclusive span. */
    @Transient
    public double getDays() {
        if (fromDate == null || toDate == null) return 0;
        if (halfDay) return 0.5;
        return ChronoUnit.DAYS.between(fromDate, toDate) + 1;
    }

    @PrePersist
    void pre() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (status == null) status = LeaveStatus.PENDING;
    }
}
