package com.micron.backend.dto;

/**
 * Returned after a successful login. role tells React which portal to
 * show: EMPLOYEE -> employee sections, ADMIN -> admin UI.
 */
public record LoginResponse(
        String token,
        String role,
        String department,
        Long employeeId,
        String fullName,
        String designation,
        String image
) {}