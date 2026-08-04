package com.micron.backend.dto;

/**
 * System Admin creates/updates a login account.
 * password required on create, optional on update (blank = keep current).
 * roleName + employeeId are optional links.
 */
public record UserRequest(
        String username,
        String password,
        String roleName,
        Long employeeId
) {}
