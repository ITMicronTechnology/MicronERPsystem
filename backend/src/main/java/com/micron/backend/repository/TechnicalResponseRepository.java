package com.micron.backend.repository;

import com.micron.backend.entity.TechnicalResponse;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface TechnicalResponseRepository extends JpaRepository<TechnicalResponse, Long> {
    Optional<TechnicalResponse> findByJobId(Long jobId);
}
