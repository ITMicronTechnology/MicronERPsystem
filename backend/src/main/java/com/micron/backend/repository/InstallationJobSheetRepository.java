package com.micron.backend.repository;

import com.micron.backend.entity.InstallationJobSheet;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InstallationJobSheetRepository extends JpaRepository<InstallationJobSheet, Long> {
    boolean existsByJobNo(String jobNo);
    List<InstallationJobSheet> findAllByOrderByCreatedAtDesc();
}
