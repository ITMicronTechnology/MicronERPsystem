package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "social_media_task")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SocialMediaTask {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    @Column(length = 1000) private String contentCreation;
    @Column(length = 1000) private String designing;
    @Column(length = 1000) private String accountHandling;
    private LocalDateTime dateTime;
    @Column(length = 1000) private String remarks;

    @PrePersist
    void pre() { if (dateTime == null) dateTime = LocalDateTime.now(); }
}
