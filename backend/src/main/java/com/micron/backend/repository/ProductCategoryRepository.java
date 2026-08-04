package com.micron.backend.repository;

import com.micron.backend.entity.ProductCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ProductCategoryRepository extends JpaRepository<ProductCategory, Long> {
    Optional<ProductCategory> findByCategoryNameIgnoreCase(String categoryName);
}
