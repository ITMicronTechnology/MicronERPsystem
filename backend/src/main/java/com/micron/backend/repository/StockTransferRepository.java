package com.micron.backend.repository;

import com.micron.backend.entity.StockTransfer;
import com.micron.backend.entity.TransferStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StockTransferRepository extends JpaRepository<StockTransfer, Long> {
    boolean existsByTransferNo(String transferNo);
    List<StockTransfer> findAllByOrderByCreatedAtDesc();
    long countByStatus(TransferStatus status);
<<<<<<< HEAD

    java.util.List<com.micron.backend.entity.StockTransfer> findByItemId(Long itemId);
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}
