package com.micron.backend.repository;

import com.micron.backend.entity.Stock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface StockRepository extends JpaRepository<Stock, Long> {

    Optional<Stock> findByItemIdAndWarehouseId(Long itemId, Long warehouseId);

    List<Stock> findByItemId(Long itemId);

    List<Stock> findByWarehouseId(Long warehouseId);

    @Query("select coalesce(sum(s.quantity),0) from Stock s where s.item.id = :itemId")
    int totalForItem(@Param("itemId") Long itemId);

    @Query("select coalesce(sum(s.quantity),0) from Stock s")
    long totalUnits();
}
