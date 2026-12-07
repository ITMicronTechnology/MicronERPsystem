package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "departments")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Department {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String departmentName;

    private String description;
<<<<<<< HEAD

    public String getName() {
        return "";
    }
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}
