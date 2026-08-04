package com.micron.backend.repository;

import com.micron.backend.entity.DeliveryRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DeliveryRecordRepository extends JpaRepository<DeliveryRecord, Long> {
    List<DeliveryRecord> findAllByOrderByCreatedAtDesc();
}
