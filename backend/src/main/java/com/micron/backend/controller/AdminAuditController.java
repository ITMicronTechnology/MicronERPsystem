package com.micron.backend.controller;

import com.micron.backend.dto.AuditSummaryResponse;
import com.micron.backend.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

/**
 * "User activity" - login times and what each user changed.
 *
 * Under /api/admin so Admin and System Admin reach it; SecurityConfig also
 * lets IT_ADMIN in, and that role is pinned to its own department HERE rather
 * than trusting the query string -- the portal sends department=IT, but a
 * request that simply left the parameter off must not return the whole
 * company. Admin and System Admin still choose freely.
 */
@RestController
@RequestMapping("/api/admin/audit")
@RequiredArgsConstructor
public class AdminAuditController {

    private final AuditService service;

    /** The department an IT Admin is locked to. */
    private static final String IT_DEPARTMENT = "IT";

    /** Both params optional: q is free text, department narrows to one team. */
    @GetMapping
    public AuditSummaryResponse audit(@RequestParam(required = false) String q,
                                      @RequestParam(required = false) String department) {
        return service.list(q, isItAdmin() ? IT_DEPARTMENT : department);
    }

    private static boolean isItAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return false;
        for (GrantedAuthority a : auth.getAuthorities()) {
            if ("ROLE_IT_ADMIN".equals(a.getAuthority())) return true;
        }
        return false;
    }
}
