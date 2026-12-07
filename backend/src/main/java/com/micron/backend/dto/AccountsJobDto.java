package com.micron.backend.dto;

import com.micron.backend.entity.AccountsJob;
import com.micron.backend.entity.ProcurementJobStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** An accounts job as the admin list and the officer's My Jobs show it. */
public record AccountsJobDto(
        Long id,
        String jobNo,
        String title,
        String jobType,
        String customerName,
        String reference,
        BigDecimal amount,
        String description,
        String priority,
        LocalDate dueDate,
        Long assignedToId,
        String assignedToName,
        String status,
        String source,
        String requestedByName,
        boolean draft,
        String workNotes,
        String completionNotes,
        String rejectReason,
        LocalDateTime startedAt,
        LocalDateTime completedAt,
        LocalDateTime updatedAt,
        LocalDateTime createdAt,
        boolean overdue
) {
    public static AccountsJobDto of(AccountsJob j) {
        boolean closed = j.getStatus() == ProcurementJobStatus.COMPLETED || j.getStatus() == ProcurementJobStatus.REJECTED;
        boolean overdue = !closed && j.getDueDate() != null && j.getDueDate().isBefore(LocalDate.now());
        return new AccountsJobDto(
                j.getId(), j.getJobNo(), j.getTitle(), j.getJobType(), j.getCustomerName(), j.getReference(),
                j.getAmount(), j.getDescription(),
                j.getPriority() != null ? j.getPriority().name() : null, j.getDueDate(),
                j.getAssignedTo() != null ? j.getAssignedTo().getId() : null,
                j.getAssignedTo() != null ? j.getAssignedTo().getFullName() : null,
                j.getStatus() != null ? j.getStatus().name() : null,
                j.getSource(), j.getRequestedByName(), j.isDraft(),
                j.getWorkNotes(), j.getCompletionNotes(), j.getRejectReason(),
                j.getStartedAt(), j.getCompletedAt(), j.getUpdatedAt(), j.getCreatedAt(), overdue);
    }
}
