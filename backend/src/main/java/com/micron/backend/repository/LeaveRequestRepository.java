package com.micron.backend.repository;

import com.micron.backend.entity.LeaveRequest;
import com.micron.backend.entity.LeaveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {

    List<LeaveRequest> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId);

    List<LeaveRequest> findAllByOrderByCreatedAtDesc();

    long countByStatus(LeaveStatus status);

    long countByEmployeeIdAndStatus(Long employeeId, LeaveStatus status);

    long countByStatusAndDecidedAtAfter(LeaveStatus status, LocalDateTime after);

    /** Everyone whose approved leave covers the given day - the "On leave today" tile. */
    @Query("select l from LeaveRequest l where l.status = :status and l.fromDate <= :day and l.toDate >= :day")
    List<LeaveRequest> findCoveringDay(@Param("status") LeaveStatus status, @Param("day") LocalDate day);

    /** One employee's requests that overlap a window - used for the monthly balance. */
    @Query("""
        select l from LeaveRequest l
        where l.employee.id = :employeeId
          and l.toDate   >= :from
          and l.fromDate <= :to
        """)
    List<LeaveRequest> findForEmployeeOverlapping(@Param("employeeId") Long employeeId,
                                                 @Param("from") LocalDate from,
                                                 @Param("to") LocalDate to);
}
