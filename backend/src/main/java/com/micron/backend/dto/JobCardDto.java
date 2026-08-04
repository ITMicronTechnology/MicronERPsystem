package com.micron.backend.dto;

import com.micron.backend.entity.JobStatus;
import com.micron.backend.entity.SupportJob;

import java.time.Duration;
import java.time.LocalDateTime;

/**
 * Job card for the Job Portal, My Jobs and the Admin job list.
 * urgency drives the card colour: GREEN under 1h, AMBER 1-4h, RED over 4h.
 */
public record JobCardDto(
        Long id,
        String jobNo,
        String customerName,
        String company,
        String contactPerson,
        String reportedIssue,
        String productType,
        String productName,
        String serial,
        String invoice,
        String supportType,
        String status,
        LocalDateTime createdAt,
        long hoursOpen,
        String urgency,
        String assignedToName
) {
    public static JobCardDto of(SupportJob j) {
        long hours = Duration.between(j.getCreatedAt(), LocalDateTime.now()).toHours();
        String urgency = j.getStatus() == JobStatus.COMPLETED ? "DONE"
                : hours < 1 ? "GREEN" : hours <= 4 ? "AMBER" : "RED";
        return new JobCardDto(
                j.getId(), j.getJobNo(),
                j.getClient().getCustomerName(), j.getClient().getCompany(),
                j.getContactPerson(), j.getReportedIssue(),
                j.getProductType(), j.getProductName(), j.getSerial(), j.getInvoice(),
                j.getSupportType() != null ? j.getSupportType().name() : null,
                j.getStatus().name(), j.getCreatedAt(), hours, urgency,
                j.getAssignedTo() != null ? j.getAssignedTo().getFullName() : null);
    }
}
