package com.micron.backend.dto;

import java.time.LocalDate;

/**
 * Admin creates/updates an employee. If username is provided, a login
 * account is created (or updated) for that employee.
 *  - role: a role NAME that must already exist in the roles table
 *    (e.g. SYSTEM_ADMIN, IT_OFFICER). Blank = no role change.
 *  - departmentId: the department the employee belongs to.
 *  - password required when creating a login, optional on update.
 *  - image: base64-encoded photo string (or URL, depending on frontend).
 */
public record EmployeeRequest(
        String firstName,
        String lastName,
        String nic,
        String phone,
        String mobile,
        String email,
        String image,
        String designation,
        LocalDate joinedDate,
        String status,
        Long departmentId,
        String username,
        String password,
        String role
) {}