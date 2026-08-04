package com.micron.backend.repository;

import com.micron.backend.entity.IntakeRecord;
import com.micron.backend.entity.IntakeStage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface IntakeRecordRepository extends JpaRepository<IntakeRecord, Long> {
    boolean existsByJobNo(String jobNo);
    Optional<IntakeRecord> findByJobNoIgnoreCase(String jobNo);
    List<IntakeRecord> findAllByOrderByCreatedAtDesc();
    long countByStage(IntakeStage stage);
}
