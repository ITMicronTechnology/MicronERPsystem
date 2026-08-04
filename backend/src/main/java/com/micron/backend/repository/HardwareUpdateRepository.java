package com.micron.backend.repository;

import com.micron.backend.entity.HardwareUpdate;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface HardwareUpdateRepository extends JpaRepository<HardwareUpdate, Long> {
    List<HardwareUpdate> findByEmployeeIdOrderByDateTimeDesc(Long employeeId);
}
