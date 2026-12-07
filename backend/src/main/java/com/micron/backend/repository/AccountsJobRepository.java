package com.micron.backend.repository;

import com.micron.backend.entity.AccountsJob;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AccountsJobRepository extends JpaRepository<AccountsJob, Long> {

    boolean existsByJobNo(String jobNo);

    List<AccountsJob> findAllByOrderByCreatedAtDesc();

    List<AccountsJob> findByAssignedToIdOrderByCreatedAtDesc(Long employeeId);
}
