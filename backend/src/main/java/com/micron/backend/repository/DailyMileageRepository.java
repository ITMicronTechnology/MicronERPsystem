package com.micron.backend.repository;

import com.micron.backend.entity.DailyMileage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DailyMileageRepository extends JpaRepository<DailyMileage, Long> {

    List<DailyMileage> findByEmployeeIdOrderByDayDesc(Long employeeId);

    Optional<DailyMileage> findByEmployeeIdAndDay(Long employeeId, LocalDate day);
}
