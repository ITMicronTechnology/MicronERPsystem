package com.micron.backend.dto;

import com.micron.backend.entity.DeliveryJob;
import com.micron.backend.entity.DeliveryJobStatus;

import java.time.Duration;
import java.time.LocalDateTime;

/**
 * Delivery job card for the Logistics dashboard, My Jobs and the admin list.
 *
 * urgency mirrors the IT job cards (GREEN / AMBER / RED / DONE) and latePercent
 * is 0-100, so a pending card that is running late can be shaded red
 * progressively rather than flipping colour in one step.
 */
public record DeliveryJobDto(
        Long id,
        String jobNo,
        String customerName,
        String address,
        String productDetails,
        Integer quantity,
        java.util.List<String> serials,
        String invoice,
        String deliveryOfficerName,
        Long deliveryOfficerId,
        String deliveryMode,
        Long customerId,
        String priority,
        java.time.LocalDate expectedDeliveryDate,
        boolean officerLocked,
        LocalDateTime issueDate,
        LocalDateTime handoverDate,
        LocalDateTime completedAt,
        String status,
        String source,
        String requestedByName,
        boolean draft,
        boolean delayTraffic,
        boolean delayVehicleIssue,
        boolean delayStoresBusy,
        boolean delayCustomerStaffOff,
        boolean delaySecurityCheck,
        boolean delaySupplierUnavailable,
        boolean delayOther,
        String delayReason,
        String rejectReason,
        LocalDateTime createdAt,
        long hoursOpen,
        String urgency,
        int latePercent
) {
    public static DeliveryJobDto of(DeliveryJob j, int warnHours, int dangerHours) {
        LocalDateTime from = j.getCreatedAt() != null ? j.getCreatedAt() : LocalDateTime.now();
        long hours = Duration.between(from, LocalDateTime.now()).toHours();
        boolean closed = j.getStatus() == DeliveryJobStatus.COMPLETED
                || j.getStatus() == DeliveryJobStatus.REJECTED;

        String urgency = closed ? "DONE"
                : hours < warnHours ? "GREEN"
                : hours <= dangerHours ? "AMBER" : "RED";

        // 0 until it passes the warn threshold, then ramps to 100 at the danger threshold.
        int late = 0;
        if (!closed && hours >= warnHours) {
            int span = Math.max(1, dangerHours - warnHours);
            late = (int) Math.min(100, Math.round((hours - warnHours) * 100.0 / span));
        }

        return new DeliveryJobDto(
                j.getId(), j.getJobNo(), j.getCustomerName(), j.getAddress(),
                j.getProductDetails(), j.getQuantity(),
                JobCardDto.splitSerials(j.getSerials()), j.getInvoice(),
                j.getDeliveryOfficer() != null ? j.getDeliveryOfficer().getFullName() : null,
                j.getDeliveryOfficer() != null ? j.getDeliveryOfficer().getId() : null,
                j.getDeliveryMode() != null ? j.getDeliveryMode().name() : null,
                j.getCustomerId(),
                j.getPriority() != null ? j.getPriority().name() : null,
                j.getExpectedDeliveryDate(),
                j.isOfficerLocked(),
                j.getIssueDate(), j.getHandoverDate(), j.getCompletedAt(),
                j.getStatus().name(),
                j.getSource() != null ? j.getSource().name() : null,
                j.getRequestedByName(), j.isDraft(),
                j.isDelayTraffic(), j.isDelayVehicleIssue(), j.isDelayStoresBusy(),
                j.isDelayCustomerStaffOff(), j.isDelaySecurityCheck(),
                j.isDelaySupplierUnavailable(), j.isDelayOther(),
                j.getDelayReason(), j.getRejectReason(),
                j.getCreatedAt(), hours, urgency, late);
    }
}
