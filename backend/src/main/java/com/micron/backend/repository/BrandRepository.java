package com.micron.backend.repository;

import com.micron.backend.entity.Brand;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface BrandRepository extends JpaRepository<Brand, Long> {
    Optional<Brand> findByBrandNameIgnoreCase(String brandName);
}
