package com.micron.backend.dto;

public record UserView(
        Long id,
        String username,
        String roleName,
        Long employeeId,
        String employeeName
) {}
