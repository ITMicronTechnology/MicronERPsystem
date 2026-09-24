package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "software_job")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SoftwareJob {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    private String softwareInstallation;
    private String softwareTesting;
    private String programming;
    private String usedLanguages;
    @Column(length = 2000) private String createdDetails;
    @Column(length = 1000) private String remarks;
    private LocalDateTime dateTime;

    @PrePersist
    void pre() { if (dateTime == null) dateTime = LocalDateTime.now(); }
}
