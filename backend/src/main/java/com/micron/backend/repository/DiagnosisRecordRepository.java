package com.micron.backend.repository;

import com.micron.backend.entity.DiagnosisRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DiagnosisRecordRepository extends JpaRepository<DiagnosisRecord, Long> {
    List<DiagnosisRecord> findAllByOrderByCreatedAtDesc();
    List<DiagnosisRecord> findByJobNoIgnoreCase(String jobNo);
}
