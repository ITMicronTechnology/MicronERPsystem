package com.micron.backend.controller;

import com.micron.backend.entity.Employee;
import com.micron.backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class ProfileController {

    private final AuthService authService;

    /** 06 My Profile - the logged-in employee's own record. */
    @GetMapping
    public Employee myProfile() {
        return authService.currentEmployee();
    }
}
