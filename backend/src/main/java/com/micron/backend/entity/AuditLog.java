package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Who did what, and when.
 *
 * Two kinds of row land here:
 *  - LOGIN / LOGIN_FAILED / LOGOUT, written by AuthService
 *  - every state-changing request (POST / PUT / PATCH / DELETE), written by
 *    AuditFilter, so "what was updated by users" is captured without having to
 *    remember to log it in each service.
 *
 * Read-only from the UI: Admin and System Admin see everything, IT Admin sees
 * only the IT department's users.
 */
@Entity
@Table(name = "audit_log")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AuditLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Login name of whoever acted; "anonymous" when nobody was logged in. */
    @Column(nullable = false)
    private String username;

    /** Role and department at the time of the action, copied so history stays true. */
    private String roleName;
    private String department;
    private String fullName;

    /** LOGIN | LOGIN_FAILED | CREATE | UPDATE | DELETE. */
    @Column(nullable = false)
    private String action;

    /** The module acted on, derived from the URL - "Leaves", "Stock", "Jobs"... */
    private String module;

    private String httpMethod;

    @Column(length = 500)
    private String path;

    /** HTTP status the request finished with, so failures are visible too. */
    private Integer statusCode;

    @Column(length = 1000)
    private String details;

    private String ipAddress;

    @Column(nullable = false)
    private LocalDateTime at;

    @PrePersist
    void pre() {
        if (at == null) at = LocalDateTime.now();
        if (username == null) username = "anonymous";
    }
}
