package com.micron.backend.dto;

import com.micron.backend.entity.ProcurementJob;
import com.micron.backend.entity.ProcurementJobStatus;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** A procurement job as the admin list and the officer's My Jobs show it. */
public record ProcurementJobDto(
        Long id,
        String jobNo,
        String title,
        String jobType,
        Long customerId,
        String customerName,
        String description,
        String itemDetails,
        Integer quantity,
        String customerReference,
        String priority,
        LocalDate dueDate,
        Long assignedToId,
        String assignedToName,
        String status,
        String source,
        String requestedByName,
        boolean draft,
        String workNotes,
        String supplierName,
        BigDecimal quotedAmount,
        String linkedReference,
        String completionNotes,
        String rejectReason,
        LocalDateTime startedAt,
        LocalDateTime completedAt,
        LocalDateTime updatedAt,
        LocalDateTime createdAt,
        long hoursOpen,
        /** Open and past its due date. */
        boolean overdue
) {
    public static ProcurementJobDto of(ProcurementJob j) {
        boolean closed = j.getStatus() == ProcurementJobStatus.COMPLETED || j.getStatus() == ProcurementJobStatus.REJECTED;
        LocalDateTime end = j.getCompletedAt() != null ? j.getCompletedAt() : LocalDateTime.now();
        long hours = j.getCreatedAt() == null ? 0 : Math.max(0, Duration.between(j.getCreatedAt(), end).toHours());
        boolean overdue = !closed && j.getDueDate() != null && j.getDueDate().isBefore(LocalDate.now());
        return new ProcurementJobDto(
                j.getId(), j.getJobNo(), j.getTitle(), j.getJobType(),
                j.getCustomerId(),
                j.getCustomerName() != null ? j.getCustomerName()
                        : j.getClient() != null ? j.getClient().getCustomerName() : null,
                j.getDescription(), j.getItemDetails(), j.getQuantity(), j.getCustomerReference(),
                j.getPriority() != null ? j.getPriority().name() : null,
                j.getDueDate(),
                j.getAssignedTo() != null ? j.getAssignedTo().getId() : null,
                j.getAssignedTo() != null ? j.getAssignedTo().getFullName() : null,
                j.getStatus() != null ? j.getStatus().name() : null,
                j.getSource(), j.getRequestedByName(), j.isDraft(),
                j.getWorkNotes(), j.getSupplierName(), j.getQuotedAmount(), j.getLinkedReference(),
                j.getCompletionNotes(), j.getRejectReason(),
                j.getStartedAt(), j.getCompletedAt(), j.getUpdatedAt(), j.getCreatedAt(),
                hours, overdue);
    }
}
