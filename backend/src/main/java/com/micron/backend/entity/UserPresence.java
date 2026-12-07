package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * When an employee was last active in the ERP. Every open portal pings the
 * server about once a minute; someone seen within the last couple of minutes
 * (and not logged out) shows a green dot in Messages, everyone else red.
 */
@Entity
@Table(name = "user_presence")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class UserPresence {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private Long employeeId;

    private LocalDateTime lastSeenAt;

    /** True from the first ping until they log out. */
    @Builder.Default
    private boolean signedIn = true;
}
