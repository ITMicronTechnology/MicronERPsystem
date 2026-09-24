package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "design_creation")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DesignCreation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    /** Flyer, Image, Sticker, Other */
    private String designType;
    private LocalDateTime dateTime;
    @Column(length = 1000) private String remarks;

    @PrePersist
    void pre() { if (dateTime == null) dateTime = LocalDateTime.now(); }
}
