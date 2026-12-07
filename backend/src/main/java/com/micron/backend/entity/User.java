package com.micron.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "app_user")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

<<<<<<< HEAD
    /** The real login key. Stays unique — this is what distinguishes the accounts. */
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Column(nullable = false, unique = true)
    private String username;

    @JsonIgnore
    @Column(nullable = false)
    private String password;

    /** Nullable so existing rows survive the migration; the seeder assigns roles on startup. */
    @ManyToOne
    @JoinColumn(name = "role_id")
    private Role role;

<<<<<<< HEAD
    /**
     * Many accounts may point at the same employee — e.g. one person holding both a
     * SALES_OFFICER and an ACCOUNTS_OFFICER login.
     *
     * Was @OneToOne, which made Hibernate generate the UNIQUE index
     * uk_app_user_employee and caused "Duplicate entry 'N' for key 'uk_app_user_employee'".
     */
    @ManyToOne
    @JoinColumn(name = "employee_id")
    private Employee employee;
}
=======
    @OneToOne
    @JoinColumn(name = "employee_id")
    private Employee employee;
}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
