package com.micron.backend.repository;

import com.micron.backend.entity.JobStatus;
import com.micron.backend.entity.SupportJob;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface SupportJobRepository extends JpaRepository<SupportJob, Long> {

    /** Job portal: open jobs no one has accepted yet */
    List<SupportJob> findByStatusAndAssignedToIsNullOrderByCreatedAtAsc(JobStatus status);

    /** My queue */
    List<SupportJob> findByAssignedToIdOrderByCreatedAtDesc(Long employeeId);

    long countByAssignedToIsNotNull();
    long countByStatus(JobStatus status);
    long countByAssignedToIdAndStatusNot(Long employeeId, JobStatus status);
<<<<<<< HEAD
    long countByAssignedToIdAndStatus(Long employeeId, JobStatus status);
    long countByAssignedToIdAndStatusAndCompletedAtAfter(Long employeeId, JobStatus status, LocalDateTime after);

    /** Dashboard period filter: still-open jobs RAISED inside the window, so
     *  completed and pending are counted over the same stretch of time. */
    long countByAssignedToIdAndStatusNotAndCreatedAtAfter(Long employeeId, JobStatus status, LocalDateTime after);

=======
    long countByAssignedToIdAndStatusAndCompletedAtAfter(Long employeeId, JobStatus status, LocalDateTime after);

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    /** Repair history for the Product page - completed jobs matching an item serial */
    List<SupportJob> findBySerialIgnoreCaseAndStatus(String serial, JobStatus status);

    /** Search jobs by customer name / company / invoice - used by product search */
    @Query("""
        select j from SupportJob j
        where lower(j.client.customerName) like lower(concat('%', :q, '%'))
           or lower(j.client.company)      like lower(concat('%', :q, '%'))
           or lower(j.invoice)             like lower(concat('%', :q, '%'))
        """)
    List<SupportJob> searchByCustomerOrInvoice(@Param("q") String q);

    boolean existsByJobNo(String jobNo);

    java.util.List<SupportJob> findAllByOrderByCreatedAtDesc();
}
