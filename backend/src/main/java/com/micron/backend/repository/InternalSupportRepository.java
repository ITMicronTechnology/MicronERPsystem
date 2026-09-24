package com.micron.backend.repository;

import com.micron.backend.entity.InternalSupportEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InternalSupportRepository extends JpaRepository<InternalSupportEntry, Long> {
    List<InternalSupportEntry> findByEmployeeIdOrderByDateTimeDesc(Long employeeId);
}
