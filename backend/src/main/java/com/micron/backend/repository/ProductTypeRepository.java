package com.micron.backend.repository;

import com.micron.backend.entity.ProductType;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ProductTypeRepository extends JpaRepository<ProductType, Long> {
    Optional<ProductType> findByTypeNameIgnoreCase(String typeName);
}
