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
        String invoice,
        SupportType supportType,
        Long assignEmployeeId
) {}
