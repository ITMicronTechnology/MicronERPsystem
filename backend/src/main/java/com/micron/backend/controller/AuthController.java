package com.micron.backend.controller;

import com.micron.backend.dto.LoginRequest;
import com.micron.backend.dto.LoginResponse;
import com.micron.backend.service.AuthService;
<<<<<<< HEAD
import jakarta.servlet.http.HttpServletRequest;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
    public LoginResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        return authService.login(request, clientIp(http));
    }

    /** Honours the proxy header when there is one, otherwise the socket address. */
    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) return forwarded.split(",")[0].trim();
        return request.getRemoteAddr();
=======
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    }
}
