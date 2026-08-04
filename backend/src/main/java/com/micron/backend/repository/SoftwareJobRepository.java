package com.micron.backend.repository;

import com.micron.backend.entity.SoftwareJob;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SoftwareJobRepository extends JpaRepository<SoftwareJob, Long> {
    List<SoftwareJob> findByEmployeeIdOrderByDateTimeDesc(Long employeeId);
}
