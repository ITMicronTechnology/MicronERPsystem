package com.micron.backend.repository;

import com.micron.backend.entity.DeliveryAdvice;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DeliveryAdviceRepository extends JpaRepository<DeliveryAdvice, Long> {
    boolean existsByAdviceNo(String adviceNo);
    List<DeliveryAdvice> findAllByOrderByCreatedAtDesc();
}
