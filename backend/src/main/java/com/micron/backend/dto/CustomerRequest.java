package com.micron.backend.dto;

import java.time.LocalDate;

/**
 * Add / edit customer form. customerCode is optional - left blank the service
 * generates the next CUS- number; sent on an update it must stay unique.
 */
public record CustomerRequest(
        String customerCode,
        String customerName,
        String company,
        String contactPerson,
        String contactNo,
        String mobile,
        String email,
        String address,
        String city,
        String billingAddress,
        String deliveryAddress,
        /** HIGH | MEDIUM | LOW — the priority column on the Customers register. */
        String priority,
        String customerType,        // KEY | REGULAR
        String taxVatNo,
        String notes,
        String status,              // Active | Inactive
        String assignedOfficer,
        LocalDate lastOrderDate
) {}
