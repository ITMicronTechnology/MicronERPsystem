package com.micron.backend.dto;

import java.util.List;

public record JobPortalResponse(
        long totalJobs,
        long assignedJobs,
        long pendingJobs,
        List<JobCardDto> availableJobs
) {}
