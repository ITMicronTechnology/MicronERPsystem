package com.micron.backend.repository;

import com.micron.backend.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    List<AuditLog> findTop500ByOrderByAtDesc();

    /**
     * Newest 500 entries for ONE department. Taking the company-wide 500 and
     * filtering afterwards would starve a small team on a busy system -- its
     * entries would fall off the end long before 500 of its own were shown.
     */
    List<AuditLog> findTop500ByDepartmentIgnoreCaseOrderByAtDesc(String department);

    List<AuditLog> findByAtAfterOrderByAtDesc(LocalDateTime after);

    List<AuditLog> findByUsernameOrderByAtDesc(String username);

    long countByAction(String action);

    long countByActionAndAtAfter(String action, LocalDateTime after);

    /* Department-scoped variants: a console that runs one team (IT Admin) must
     * see its own team's totals, not the company's. */

    long countByActionAndDepartmentIgnoreCase(String action, String department);

    long countByActionAndAtAfterAndDepartmentIgnoreCase(
            String action, LocalDateTime after, String department);
}
