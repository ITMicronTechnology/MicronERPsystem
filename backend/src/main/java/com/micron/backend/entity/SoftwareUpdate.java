package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "software_update")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SoftwareUpdate {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    private String softwareName;
    private String version;
    private String itemSerial;
    private LocalDateTime dateTime;
    @Column(length = 1000) private String remarks;

    @PrePersist
    void pre() { if (dateTime == null) dateTime = LocalDateTime.now(); }
}
