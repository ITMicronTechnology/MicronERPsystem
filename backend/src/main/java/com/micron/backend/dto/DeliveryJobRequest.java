package com.micron.backend.dto;

import java.time.LocalDateTime;

/**
 * Create / update body for a delivery job. Used by the admin job form, by the
 * officer's emergency-job form and by the officer when submitting progress -
 * only the fields a caller sends are applied.
 */
public record DeliveryJobRequest(
        String customerName,
        String address,
        String productDetails,
        Integer quantity,
        /** One entry per unit; the list cannot be longer than `quantity`. */
        java.util.List<String> serials,
        String invoice,
        String deliveryMode,               // VEHICLE | PICK_ME
        LocalDateTime issueDate,
        LocalDateTime handoverDate,
        Long assignEmployeeId,             // delivery officer; admin form only
        /** Links the job to a customer record when the name was picked from the database. */
        Long customerId,
        /** HIGH | MEDIUM | LOW. */
        String priority,
        /** Date promised to the customer (yyyy-MM-dd). */
        java.time.LocalDate expectedDeliveryDate,
        /** Locks the assigned delivery officer so the job cannot be moved. */
        Boolean officerLocked,
        String source,                     // ADMIN | SYSTEM_ADMIN | IT_DEPARTMENT | EMERGENCY
        String status,                     // PENDING | IN_PROGRESS | COMPLETED
        Boolean draft,
        Boolean delayTraffic,
        Boolean delayVehicleIssue,
        Boolean delayStoresBusy,
        Boolean delayCustomerStaffOff,
        Boolean delaySecurityCheck,
        Boolean delaySupplierUnavailable,
        Boolean delayOther,
        String delayReason
) {}
