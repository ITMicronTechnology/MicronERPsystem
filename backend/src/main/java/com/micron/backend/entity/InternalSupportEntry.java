package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "internal_support")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InternalSupportEntry {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    private String departmentAttended;
    private String productType;
    private String itemName;
    private String serial;
    @Column(length = 2000) private String issue;
    @Column(length = 2000) private String solution;
    private String testing;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private JobStatus jobStatus = JobStatus.PENDING;

    private LocalDateTime dateTime;

    @PrePersist
    void pre() { if (dateTime == null) dateTime = LocalDateTime.now(); }
}
