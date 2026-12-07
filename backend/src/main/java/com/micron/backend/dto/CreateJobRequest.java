package com.micron.backend.dto;

import com.micron.backend.entity.SupportType;

/**
 * Admin creates (or edits) a job. Either pick an existing customer by
 * customerId, or provide customerName + contactNo to register a new one.
 * assignEmployeeId immediately assigns the job to an employee (optional).
 */
public record CreateJobRequest(
        Long customerId,
        String customerName,
        String company,
        String contactNo,
        String email,
        String contactPerson,
        String reportedIssue,
        String productType,
        String productName,
        String serial,
<<<<<<< HEAD
        /** How many units the job covers. Null or below 1 is treated as 1. */
        Integer quantity,
        /** One entry per unit; the first becomes `serial`. */
        java.util.List<String> serials,
        String invoice,
        SupportType supportType,
        Long assignEmployeeId,
        /** Job level: HIGH | MEDIUM | LOW. */
        String priority,
        /** Emergency job logged by an IT officer. */
        Boolean emergency
=======
        String invoice,
        SupportType supportType,
        Long assignEmployeeId
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
) {}
