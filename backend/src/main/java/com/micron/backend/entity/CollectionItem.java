package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/** Created automatically when a technical response is submitted with QC pass = No. */
@Entity
@Table(name = "collection_item")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CollectionItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "response_id")
    private TechnicalResponse response;

    private String fromLocation;
    private String toLocation;
    private String remarks;
    private LocalDateTime dateTime;

    @PrePersist
    void pre() { if (dateTime == null) dateTime = LocalDateTime.now(); }
}
