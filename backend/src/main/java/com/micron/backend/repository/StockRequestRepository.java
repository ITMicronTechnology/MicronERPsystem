package com.micron.backend.repository;

import com.micron.backend.entity.StockRequest;
import com.micron.backend.entity.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StockRequestRepository extends JpaRepository<StockRequest, Long> {
    boolean existsByRequestNo(String requestNo);
    List<StockRequest> findAllByOrderByCreatedAtDesc();
    long countByStatus(RequestStatus status);


    List<StockRequest> findByRequestedByOrderByCreatedAtDesc(String requestedBy);

    java.util.List<com.micron.backend.entity.StockRequest> findByItemId(Long itemId);
}
