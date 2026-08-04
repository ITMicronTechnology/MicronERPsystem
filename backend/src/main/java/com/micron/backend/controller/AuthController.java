package com.micron.backend.controller;

import com.micron.backend.dto.LoginRequest;
import com.micron.backend.dto.LoginResponse;
import com.micron.backend.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    /**
     * Login page endpoint. The response role tells React which portal to
     * show: EMPLOYEE -> employee sections, ADMIN -> admin UI.
     */
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }
}
