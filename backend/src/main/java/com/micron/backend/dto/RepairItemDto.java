package com.micron.backend.dto;

import com.micron.backend.entity.SupportJob;
import com.micron.backend.entity.TechnicalResponse;

import java.time.LocalDateTime;

/**
 * A unit in for repair, for the admin Stocks > Repair Items screens.
 * The same shape serves both the live list and the history.
 */
public record RepairItemDto(
        Long jobId,
        String jobNo,
        String customerName,
        String company,
        String contactNo,
        String productType,
        String productName,
        String serial,
        String invoice,
        String reportedIssue,
        String problemFound,
        String givenSolution,
        String status,
        boolean emergency,
        String assignedToName,
        LocalDateTime createdAt,
        LocalDateTime completedAt
) {
    public static RepairItemDto of(SupportJob j, TechnicalResponse resp) {
        return new RepairItemDto(
                j.getId(), j.getJobNo(),
                j.getClient() != null ? j.getClient().getCustomerName() : null,
                j.getClient() != null ? j.getClient().getCompany() : null,
                j.getClient() != null ? j.getClient().getContactNo() : null,
                j.getProductType(), j.getProductName(), j.getSerial(), j.getInvoice(),
                j.getReportedIssue(),
                resp != null ? resp.getProblemFound() : null,
                resp != null ? resp.getGivenSolution() : null,
                j.getStatus().name(),
                j.isEmergency(),
                j.getAssignedTo() != null ? j.getAssignedTo().getFullName() : null,
                j.getCreatedAt(), j.getCompletedAt());
    }
}
