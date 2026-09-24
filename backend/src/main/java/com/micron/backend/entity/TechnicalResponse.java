package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * One technical response per job. Saved as draft (auto-save) while the
 * employee works; submitted when finished. QC fail creates a CollectionItem.
 */
@Entity
@Table(name = "technical_response")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TechnicalResponse {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @OneToOne(optional = false)
    @JoinColumn(name = "job_id", unique = true)
    private SupportJob job;

    private String problemFound;

    @Column(length = 3000)
    private String givenSolution;

    private String updatedParts;

    /** All serials according to item; if parts repaired, all part serials */
    @Column(length = 2000)
    private String serialNumbers;

    private String invoice;
    private String testing;

    private Boolean qcPass;
    private Boolean jobCompleted;

    /** true while auto-saved / saved as draft */
    @Builder.Default
    private boolean draft = true;

    private LocalDateTime updatedAt;

    @PreUpdate @PrePersist
    void touch() { updatedAt = LocalDateTime.now(); }
}
