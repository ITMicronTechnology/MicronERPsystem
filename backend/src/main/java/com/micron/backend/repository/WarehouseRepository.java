package com.micron.backend.repository;

import com.micron.backend.entity.Warehouse;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface WarehouseRepository extends JpaRepository<Warehouse, Long> {
    Optional<Warehouse> findByWarehouseNameIgnoreCase(String warehouseName);
}
