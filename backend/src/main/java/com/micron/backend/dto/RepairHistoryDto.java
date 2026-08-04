package com.micron.backend.dto;

import java.time.LocalDateTime;

public record RepairHistoryDto(
        String jobNo,
        String reportedIssue,
        String problemFound,
        String givenSolution,
        String completedByOfficer,
        LocalDateTime completedAt
) {}
