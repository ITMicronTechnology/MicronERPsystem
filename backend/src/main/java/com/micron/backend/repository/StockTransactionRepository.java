package com.micron.backend.repository;

import com.micron.backend.entity.StockTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StockTransactionRepository extends JpaRepository<StockTransaction, Long> {
    boolean existsByTxnNo(String txnNo);
    List<StockTransaction> findTop50ByOrderByCreatedAtDesc();
    List<StockTransaction> findByItemIdOrderByCreatedAtDesc(Long itemId);
}
