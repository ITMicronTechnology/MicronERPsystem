package com.micron.backend.repository;

import com.micron.backend.entity.DesignCreation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DesignCreationRepository extends JpaRepository<DesignCreation, Long> {
    List<DesignCreation> findByEmployeeIdOrderByDateTimeDesc(Long employeeId);
}
