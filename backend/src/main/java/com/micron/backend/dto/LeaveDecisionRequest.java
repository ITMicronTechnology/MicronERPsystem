package com.micron.backend.dto;

/** Admin / system admin decision on a pending leave request. */
public record LeaveDecisionRequest(
        String action,     // APPROVE | REJECT
        String remarks
) {}
