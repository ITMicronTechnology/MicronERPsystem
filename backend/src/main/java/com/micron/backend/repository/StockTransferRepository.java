package com.micron.backend.repository;

import com.micron.backend.entity.StockTransfer;
import com.micron.backend.entity.TransferStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StockTransferRepository extends JpaRepository<StockTransfer, Long> {
    boolean existsByTransferNo(String transferNo);
    List<StockTransfer> findAllByOrderByCreatedAtDesc();
    long countByStatus(TransferStatus status);

    java.util.List<com.micron.backend.entity.StockTransfer> findByItemId(Long itemId);
}
