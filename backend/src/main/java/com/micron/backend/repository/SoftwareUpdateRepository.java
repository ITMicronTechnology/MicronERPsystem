package com.micron.backend.repository;

import com.micron.backend.entity.SoftwareUpdate;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SoftwareUpdateRepository extends JpaRepository<SoftwareUpdate, Long> {
    List<SoftwareUpdate> findByEmployeeIdOrderByDateTimeDesc(Long employeeId);
}
