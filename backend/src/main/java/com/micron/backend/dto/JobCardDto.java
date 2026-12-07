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
<<<<<<< HEAD
        Long customerId,
        String customerName,
        String company,
        String contactPerson,
        /**
         * Phone number the technician calls. Taken from the job when the desk
         * typed one, otherwise from the customer record — an assigned job must
         * never reach an officer with no way to reach the customer.
         */
        String contactNo,
        /** Job level: HIGH | MEDIUM | LOW. */
        String priority,
=======
        String customerName,
        String company,
        String contactPerson,
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        String reportedIssue,
        String productType,
        String productName,
        String serial,
<<<<<<< HEAD
        Integer quantity,
        java.util.List<String> serials,
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        String invoice,
        String supportType,
        String status,
        LocalDateTime createdAt,
        long hoursOpen,
        String urgency,
<<<<<<< HEAD
        String assignedToName,
        boolean emergency
=======
        String assignedToName
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
) {
    public static JobCardDto of(SupportJob j) {
        long hours = Duration.between(j.getCreatedAt(), LocalDateTime.now()).toHours();
        String urgency = j.getStatus() == JobStatus.COMPLETED ? "DONE"
                : hours < 1 ? "GREEN" : hours <= 4 ? "AMBER" : "RED";
        return new JobCardDto(
                j.getId(), j.getJobNo(),
<<<<<<< HEAD
                j.getClient() != null ? j.getClient().getId() : null,
                j.getClient() != null ? j.getClient().getCustomerName() : null,
                j.getClient() != null ? j.getClient().getCompany() : null,
                j.getContactPerson(), contactNumber(j),
                j.getPriority() != null ? j.getPriority().name() : null,
                j.getReportedIssue(),
                j.getProductType(), j.getProductName(), j.getSerial(),
                j.getQuantity() == null ? 1 : j.getQuantity(), splitSerials(j.getSerials()),
                j.getInvoice(),
                j.getSupportType() != null ? j.getSupportType().name() : null,
                j.getStatus().name(), j.getCreatedAt(), hours, urgency,
                j.getAssignedTo() != null ? j.getAssignedTo().getFullName() : null,
                j.isEmergency());
    }

    /** The job's own number, falling back to the customer's, then their mobile. */
    private static String contactNumber(SupportJob j) {
        if (notBlank(j.getContactNo())) return j.getContactNo();
        if (j.getClient() == null) return null;
        if (notBlank(j.getClient().getContactNo())) return j.getClient().getContactNo();
        return notBlank(j.getClient().getMobile()) ? j.getClient().getMobile() : null;
    }

    private static boolean notBlank(String v) { return v != null && !v.isBlank(); }

    /** Stored one per line; an empty column becomes an empty list, never null. */
    public static java.util.List<String> splitSerials(String raw) {
        if (raw == null || raw.isBlank()) return java.util.List.of();
        return java.util.Arrays.stream(raw.split("\\R"))
                .map(String::trim).filter(v -> !v.isEmpty()).toList();
    }

    /** The inverse — a list back into the stored column. Null when empty. */
    public static String joinSerials(java.util.List<String> list) {
        if (list == null) return null;
        java.util.List<String> clean = list.stream()
                .filter(java.util.Objects::nonNull).map(String::trim)
                .filter(v -> !v.isEmpty()).distinct().toList();
        return clean.isEmpty() ? null : String.join("\n", clean);
=======
                j.getClient().getCustomerName(), j.getClient().getCompany(),
                j.getContactPerson(), j.getReportedIssue(),
                j.getProductType(), j.getProductName(), j.getSerial(), j.getInvoice(),
                j.getSupportType() != null ? j.getSupportType().name() : null,
                j.getStatus().name(), j.getCreatedAt(), hours, urgency,
                j.getAssignedTo() != null ? j.getAssignedTo().getFullName() : null);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    }
}
