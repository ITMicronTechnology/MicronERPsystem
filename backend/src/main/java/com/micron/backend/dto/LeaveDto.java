package com.micron.backend.dto;

import com.micron.backend.entity.Employee;
import com.micron.backend.entity.LeaveRequest;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** Flat view of a leave request - what both My Leaves and the admin list render. */
public record LeaveDto(
        Long id,
        Long employeeId,
        String employeeName,
        String designation,
        String department,
        String leaveType,
        LocalDate fromDate,
        LocalDate toDate,
        boolean halfDay,
        double days,
        String reason,
        String contactDuringLeave,
        String status,
        String decidedByName,
        LocalDateTime decidedAt,
        String decisionRemarks,
        LocalDateTime createdAt
) {
    public static LeaveDto of(LeaveRequest l) {
        Employee e = l.getEmployee();
        return new LeaveDto(
                l.getId(),
                e != null ? e.getId() : null,
                e != null ? e.getFullName() : "-",
                e != null ? e.getDesignation() : null,
                e != null && e.getDepartment() != null ? e.getDepartment().getDepartmentName() : null,
                l.getLeaveType() != null ? l.getLeaveType().name() : null,
                l.getFromDate(),
                l.getToDate(),
                l.isHalfDay(),
                l.getDays(),
                l.getReason(),
                l.getContactDuringLeave(),
                l.getStatus() != null ? l.getStatus().name() : null,
                l.getDecidedByName(),
                l.getDecidedAt(),
                l.getDecisionRemarks(),
                l.getCreatedAt());
    }
}
