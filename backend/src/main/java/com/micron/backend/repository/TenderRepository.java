package com.micron.backend.repository;

import com.micron.backend.entity.Tender;
import com.micron.backend.entity.TenderOutcome;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TenderRepository extends JpaRepository<Tender, Long> {
    boolean existsByTenderNo(String tenderNo);
    List<Tender> findAllByOrderByCreatedAtDesc();
    long countByOutcome(TenderOutcome outcome);
}
