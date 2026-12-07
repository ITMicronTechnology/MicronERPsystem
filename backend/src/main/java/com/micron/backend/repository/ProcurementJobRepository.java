package com.micron.backend.repository;

import com.micron.backend.entity.ProcurementJob;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProcurementJobRepository extends JpaRepository<ProcurementJob, Long> {

    boolean existsByJobNo(String jobNo);

    List<ProcurementJob> findAllByOrderByCreatedAtDesc();

    /** An officer's "My Jobs". */
    List<ProcurementJob> findByAssignedToIdOrderByCreatedAtDesc(Long employeeId);
}
