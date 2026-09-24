package com.micron.backend.repository;

import com.micron.backend.entity.ProductReturn;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ProductReturnRepository extends JpaRepository<ProductReturn, Long> {

    List<ProductReturn> findByClientIdOrderByReturnDateDesc(Long clientId);

    List<ProductReturn> findAllByOrderByCreatedAtDesc();

    /** Returns booked against one order - unlinked when that order is deleted. */
    @Query("select p from ProductReturn p where p.order.id = :orderId")
    List<ProductReturn> findForOrder(@Param("orderId") Long orderId);

    boolean existsByReturnNo(String returnNo);

    /* ---- repair workflow (Return screens: Pending / In Progress / Completed) ---- */

    java.util.List<ProductReturn> findByRepairStageOrderByCreatedAtDesc(
            com.micron.backend.entity.RepairStage stage);

    java.util.List<ProductReturn> findBySourceOrderByCreatedAtDesc(
            com.micron.backend.entity.ReturnSource source);

    java.util.List<ProductReturn> findByAssignedToIdOrderByCreatedAtDesc(Long employeeId);

    long countByRepairStage(com.micron.backend.entity.RepairStage stage);

    boolean existsBySerialIgnoreCase(String serial);
}
