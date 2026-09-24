package com.micron.backend.dto;

/**
 * Resolve a warranty claim. status = UNDER_REVIEW / APPROVED / REJECTED /
 * RESOLVED. When approving, set spawnTicket=true to create a free service
 * ticket for the repair.
 */
public record ClaimResolveReq(
        String status, String resolutionNotes,
        Boolean spawnTicket, Long assignToId
) {}
