package com.micron.backend.security;

import com.micron.backend.service.AuditService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Records every state-changing request in the audit trail, so the admin
 * screens can show what each user updated and when without every service
 * having to remember to log it.
 *
 * Runs after JwtFilter (wired in SecurityConfig) so the caller is known.
 * Reads are ignored - only POST / PUT / PATCH / DELETE are recorded, and
 * logins are recorded by AuthService instead, with their own outcome.
 */
@Component
@RequiredArgsConstructor
public class AuditFilter extends OncePerRequestFilter {

    private final AuditService auditService;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        chain.doFilter(request, response);

        try {
            String method = request.getMethod();
            if ("GET".equalsIgnoreCase(method) || "OPTIONS".equalsIgnoreCase(method)) return;

            String path = request.getRequestURI();
            if (path == null || !path.startsWith("/api")) return;
            // AuthService records logins itself, with success/failure.
            if (path.startsWith("/api/auth/")) return;
            if (path.startsWith("/api/messages/") && path.endsWith("read")) return;   // read receipts
            if (path.startsWith("/api/messages/read-all")) return;
            if (path.equals("/api/messages/heartbeat") || path.equals("/api/messages/offline")) return;

            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String username = auth != null && auth.getPrincipal() instanceof String u ? u : "anonymous";
            if ("anonymousUser".equals(username)) username = "anonymous";

            auditService.recordChange(username, method, path, response.getStatus(), clientIp(request));
        } catch (RuntimeException e) {
            // The response has already been written; auditing must not break it.
            System.err.println("[audit] filter could not record request: " + e.getMessage());
        }
    }

    /** Honours the proxy header when there is one, otherwise the socket address. */
    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) return forwarded.split(",")[0].trim();
        return request.getRemoteAddr();
    }
}
