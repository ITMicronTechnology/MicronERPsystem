package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** One day's odometer reading for a delivery officer: start, end and the Km run. */
@Entity
@Table(
        name = "daily_mileage",
        // One row per officer per day - saveMileage() upserts on this pair.
        uniqueConstraints = @UniqueConstraint(name = "uk_daily_mileage_employee_day",
                                             columnNames = {"employee_id", "day"})
)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DailyMileage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    @Column(nullable = false)
    private LocalDate day;

    private Integer startKm;
    private Integer endKm;
    private String vehicleNo;

    @Column(length = 1000)
    private String remarks;

    private LocalDateTime createdAt;

    /** Km covered. Zero until the end reading is entered. */
    @Transient
    public int getTotalKm() {
        if (startKm == null || endKm == null) return 0;
        return Math.max(0, endKm - startKm);
    }

    @PrePersist
    void pre() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (day == null) day = LocalDate.now();
    }
}
