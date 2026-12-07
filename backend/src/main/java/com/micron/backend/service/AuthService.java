package com.micron.backend.service;

import com.micron.backend.dto.LoginRequest;
import com.micron.backend.dto.LoginResponse;
import com.micron.backend.entity.Employee;
import com.micron.backend.entity.User;
import com.micron.backend.repository.UserRepository;
import com.micron.backend.security.JwtUtil;
import lombok.RequiredArgsConstructor;
<<<<<<< HEAD
import org.springframework.security.authentication.AnonymousAuthenticationToken;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
<<<<<<< HEAD
import org.springframework.transaction.annotation.Transactional;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepo;
    private final PasswordEncoder encoder;
    private final JwtUtil jwtUtil;
<<<<<<< HEAD
    private final AuditService auditService;

    /**
     * Signs a user in and records the attempt in the audit trail, so the admin
     * screens can show who logged in and when - failures included.
     *
     * One employee may hold several accounts, so everything here resolves through
     * the username, never through the employee.
     */
    @Transactional
    public LoginResponse login(LoginRequest req, String ipAddress) {
        String username = req.username().trim();
        User user = userRepo.findByUsername(username).orElse(null);
        if (user == null || !encoder.matches(req.password(), user.getPassword())) {
            auditService.recordLogin(username, false, ipAddress);
            throw new BadCredentialsException("Invalid username or password");
        }
        auditService.recordLogin(username, true, ipAddress);
=======

    public LoginResponse login(LoginRequest req) {
        User user = userRepo.findByUsername(req.username().trim())
                .orElseThrow(() -> new BadCredentialsException("Invalid username or password"));
        if (!encoder.matches(req.password(), user.getPassword()))
            throw new BadCredentialsException("Invalid username or password");
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

        String roleName = user.getRole() != null ? user.getRole().getRoleName() : "UNASSIGNED";
        Employee emp = user.getEmployee();
        String dept = emp != null && emp.getDepartment() != null
                ? emp.getDepartment().getDepartmentName() : null;
<<<<<<< HEAD

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        return new LoginResponse(
                jwtUtil.generateToken(user.getUsername(), roleName),
                roleName,
                dept,
                emp != null ? emp.getId() : null,
                emp != null ? emp.getFullName() : user.getUsername(),
                emp != null ? emp.getDesignation() : null,
<<<<<<< HEAD
                emp != null ? toDataUrl(emp.getImage()) : null);
    }

    /**
     * The account behind the current request.
     *
     * Uses auth.getName() rather than casting the principal: depending on how the
     * JWT filter builds the token, the principal may be a String OR a UserDetails.
     * getName() returns the username in both cases.
     */
    @Transactional(readOnly = true)
    public User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()
                || auth instanceof AnonymousAuthenticationToken
                || "anonymousUser".equals(auth.getName())) {
            throw new BadCredentialsException("Not logged in");
        }
        return userRepo.findByUsername(auth.getName())
                .orElseThrow(() -> new BadCredentialsException("User not found: " + auth.getName()));
    }

    @Transactional(readOnly = true)
=======
                emp != null ? emp.getImage() : null);
    }

    public User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof String username)
                || "anonymousUser".equals(username)) {
            throw new BadCredentialsException("Not logged in");
        }
        return userRepo.findByUsername(username)
                .orElseThrow(() -> new BadCredentialsException("User not found"));
    }

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    public Employee currentEmployee() {
        Employee emp = currentUser().getEmployee();
        if (emp == null) throw new RuntimeException("No employee record linked to this account");
        return emp;
    }
<<<<<<< HEAD

    /**
     * Normalises whatever is in employee.image into a browser-ready src.
     * Handles an existing data-URL (your upload path stores these), bare base64,
     * and MIME-wrapped base64 with line breaks.
     */
    public static String toDataUrl(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String clean = raw.replaceAll("\\s", "");
        if (clean.startsWith("data:")) return clean;
        String mime = clean.startsWith("iVBORw0") ? "image/png"
                : clean.startsWith("R0lGOD")  ? "image/gif"
                : clean.startsWith("UklGR")   ? "image/webp"
                : "image/jpeg";
        return "data:" + mime + ";base64," + clean;
    }
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}