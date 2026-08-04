package com.micron.backend.repository;

import com.micron.backend.entity.PurchaseOrderSummary;
import com.micron.backend.entity.PoStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PurchaseOrderSummaryRepository extends JpaRepository<PurchaseOrderSummary, Long> {
    List<PurchaseOrderSummary> findAllByOrderByCreatedAtDesc();
    long countByStatus(PoStatus status);
}
