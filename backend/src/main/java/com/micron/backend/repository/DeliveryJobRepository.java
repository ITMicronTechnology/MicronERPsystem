package com.micron.backend.repository;

import com.micron.backend.entity.DeliveryJob;
import com.micron.backend.entity.DeliveryJobStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DeliveryJobRepository extends JpaRepository<DeliveryJob, Long> {

    List<DeliveryJob> findByDeliveryOfficerIdOrderByCreatedAtDesc(Long employeeId);

    List<DeliveryJob> findAllByOrderByCreatedAtDesc();

    List<DeliveryJob> findByStatusOrderByCreatedAtAsc(DeliveryJobStatus status);

    boolean existsByJobNo(String jobNo);

    long countByStatus(DeliveryJobStatus status);
}
