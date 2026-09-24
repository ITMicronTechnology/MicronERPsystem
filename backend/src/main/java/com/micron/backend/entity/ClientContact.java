package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

/** Phase 1: CLIENT_CONTACTS — multiple contact people per client company. */
@Entity
@Table(name = "client_contacts")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ClientContact {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name = "client_id")
    private Client client;

    @Column(nullable = false)
    private String contactName;
    private String designation;
    private String mobile;
    private String email;
}
