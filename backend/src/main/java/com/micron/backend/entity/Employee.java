package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "employee")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Employee {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false) private String firstName;
    @Column(nullable = false) private String lastName;
    @Column(unique = true)    private String nic;
    private String phone;
    private String mobile;
    private String email;

    @Lob
    @Column(name = "image", columnDefinition = "LONGTEXT")
    private String image;

    private String designation;
    private LocalDate joinedDate;

    /** EMPLOYEES.department_id in the diagram */
    @ManyToOne
    @JoinColumn(name = "department_id")
    private Department department;

    @Builder.Default
    private String status = "Active";

    @Transient
    public String getFullName() { return firstName + " " + lastName; }
}