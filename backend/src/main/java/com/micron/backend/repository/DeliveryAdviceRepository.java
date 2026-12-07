package com.micron.backend.repository;

import com.micron.backend.entity.DeliveryAdvice;
import org.springframework.data.jpa.repository.JpaRepository;
<<<<<<< HEAD
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DeliveryAdviceRepository extends JpaRepository<DeliveryAdvice, Long> {

    boolean existsByAdviceNo(String adviceNo);

    List<DeliveryAdvice> findAllByOrderByCreatedAtDesc();

    @Query("SELECT d FROM DeliveryAdvice d LEFT JOIN FETCH d.lines WHERE d.id = :id")
    Optional<DeliveryAdvice> findByIdWithLines(@Param("id") Long id);

    @Query("SELECT DISTINCT d FROM DeliveryAdvice d LEFT JOIN FETCH d.lines ORDER BY d.createdAt DESC")
    List<DeliveryAdvice> findAllWithLinesOrderByCreatedAtDesc();
}
=======
import java.util.List;

public interface DeliveryAdviceRepository extends JpaRepository<DeliveryAdvice, Long> {
    boolean existsByAdviceNo(String adviceNo);
    List<DeliveryAdvice> findAllByOrderByCreatedAtDesc();
}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
