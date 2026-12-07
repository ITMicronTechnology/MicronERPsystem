package com.micron.backend.entity;

import jakarta.persistence.*;
import lombok.*;

/** WAREHOUSES from the ERP diagram. */
@Entity
@Table(name = "warehouses")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Warehouse {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String warehouseName;

    private String location;
    private String description;

    @Builder.Default
    private String status = "Active";
<<<<<<< HEAD

    public String getName() {
        return "";
    }
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}
