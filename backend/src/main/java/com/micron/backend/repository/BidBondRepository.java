package com.micron.backend.repository;

import com.micron.backend.entity.BidBond;
import com.micron.backend.entity.BondStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BidBondRepository extends JpaRepository<BidBond, Long> {
    boolean existsByBondNo(String bondNo);
    List<BidBond> findAllByOrderByCreatedAtDesc();
    long countByStatus(BondStatus status);
}
