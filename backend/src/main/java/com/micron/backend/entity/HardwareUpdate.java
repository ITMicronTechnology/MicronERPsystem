package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "hardware_update")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class HardwareUpdate {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    private String hardwareName;
    private String updatedParts;
    private String itemSerial;
    private LocalDateTime dateTime;
    @Column(length = 1000) private String remarks;

    @PrePersist
    void pre() { if (dateTime == null) dateTime = LocalDateTime.now(); }
}
