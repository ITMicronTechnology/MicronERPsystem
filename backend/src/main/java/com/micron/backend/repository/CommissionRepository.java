package com.micron.backend.repository;

import com.micron.backend.entity.Commission;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CommissionRepository extends JpaRepository<Commission, Long> {
    boolean existsByCommissionNo(String commissionNo);
    List<Commission> findAllByOrderByCreatedAtDesc();
}
