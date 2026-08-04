package com.micron.backend.repository;

import com.micron.backend.entity.SocialMediaTask;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SocialMediaTaskRepository extends JpaRepository<SocialMediaTask, Long> {
    List<SocialMediaTask> findByEmployeeIdOrderByDateTimeDesc(Long employeeId);
}
