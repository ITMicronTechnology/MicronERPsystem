package com.micron.backend.service;

import com.micron.backend.dto.AuditSummaryResponse;
import com.micron.backend.entity.AuditLog;
import com.micron.backend.entity.Employee;
import com.micron.backend.entity.User;
import com.micron.backend.repository.AuditLogRepository;
import com.micron.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Login and update trail. Writing is fire-and-forget - auditing must never
 * break the request it is recording, so every write is wrapped.
 */
@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditRepo;
    private final UserRepository userRepo;

    /* ==================== WRITING ==================== */

    /**
     * Records a successful or failed login attempt.
     *
     * The account is looked up either way: a failed attempt on a known
     * username still belongs to that user's department, and without it the
     * "failed logins" figure on a single-team console would always read zero.
     * An unknown username has no department, which is correct -- it belongs to
     * no team.
     */
    @Transactional
    public void recordLogin(String username, boolean success, String ipAddress) {
        User user = userRepo.findByUsername(username).orElse(null);
        save(AuditLog.builder()
                .username(username)
                .roleName(user != null && user.getRole() != null ? user.getRole().getRoleName() : null)
                .department(departmentOf(user))
                .fullName(user != null && user.getEmployee() != null ? user.getEmployee().getFullName() : null)
                .action(success ? "LOGIN" : "LOGIN_FAILED")
                .module("Authentication")
                .httpMethod("POST")
                .path("/api/auth/login")
                .statusCode(success ? 200 : 401)
                .details(success ? "Signed in" : "Sign-in failed - wrong username or password")
                .ipAddress(ipAddress)
                .build());
    }

    /** Records one state-changing request. Called by AuditFilter. */
    @Transactional
    public void recordChange(String username, String method, String path, int statusCode, String ipAddress) {
        User user = userRepo.findByUsername(username).orElse(null);
        save(AuditLog.builder()
                .username(username)
                .roleName(user != null && user.getRole() != null ? user.getRole().getRoleName() : null)
                .department(departmentOf(user))
                .fullName(user != null && user.getEmployee() != null ? user.getEmployee().getFullName() : null)
                .action(actionFor(method))
                .module(moduleFor(path))
                .httpMethod(method)
                .path(path)
                .statusCode(statusCode)
                .details(describe(method, path, statusCode))
                .ipAddress(ipAddress)
                .build());
    }

    private void save(AuditLog log) {
        try {
            auditRepo.save(log);
        } catch (RuntimeException e) {
            // Never let auditing break the request it is describing.
            System.err.println("[audit] could not record entry: " + e.getMessage());
        }
    }

    /* ==================== READING ==================== */

    /**
     * @param q          free text over user, action, module, path or details
     * @param department when set, only users from that department (IT Admin
     *                   sees IT only)
     */
    public AuditSummaryResponse list(String q, String department) {
        LocalDateTime dayStart = LocalDate.now().atStartOfDay();
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();

        String needle = q == null ? "" : q.trim().toLowerCase();
        String dept = department == null ? "" : department.trim();

        List<AuditLog> newest = dept.isEmpty()
                ? auditRepo.findTop500ByOrderByAtDesc()
                : auditRepo.findTop500ByDepartmentIgnoreCaseOrderByAtDesc(dept);

        List<AuditLog> rows = new ArrayList<>();
        for (AuditLog l : newest) {
            if (!needle.isEmpty() && !matches(l, needle)) continue;
            rows.add(l);
        }

        // The four headline counts follow the same department filter as the
        // rows below them -- otherwise the IT Admin console would show the
        // company's login total over a list of only IT entries.
        return new AuditSummaryResponse(
                countAction("LOGIN", null, dept),
                countAction("LOGIN", dayStart, dept),
                countAction("LOGIN_FAILED", monthStart, dept),
                countAction("UPDATE", monthStart, dept)
                        + countAction("CREATE", monthStart, dept)
                        + countAction("DELETE", monthStart, dept),
                rows);
    }

    /**
     * One count, optionally narrowed to entries after {@code since} and to one
     * department. A blank department means "every department".
     */
    private long countAction(String action, LocalDateTime since, String dept) {
        boolean scoped = dept != null && !dept.isEmpty();
        if (since == null) {
            return scoped
                    ? auditRepo.countByActionAndDepartmentIgnoreCase(action, dept)
                    : auditRepo.countByAction(action);
        }
        return scoped
                ? auditRepo.countByActionAndAtAfterAndDepartmentIgnoreCase(action, since, dept)
                : auditRepo.countByActionAndAtAfter(action, since);
    }

    /* ==================== HELPERS ==================== */

    private static String departmentOf(User user) {
        if (user == null || user.getEmployee() == null) return null;
        Employee e = user.getEmployee();
        return e.getDepartment() != null ? e.getDepartment().getDepartmentName() : null;
    }

    private static boolean matches(AuditLog l, String needle) {
        return contains(l.getUsername(), needle)
                || contains(l.getFullName(), needle)
                || contains(l.getAction(), needle)
                || contains(l.getModule(), needle)
                || contains(l.getPath(), needle)
                || contains(l.getRoleName(), needle)
                || contains(l.getDetails(), needle);
    }

    private static boolean contains(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    private static String actionFor(String method) {
        return switch (method == null ? "" : method.toUpperCase()) {
            case "POST" -> "CREATE";
            case "DELETE" -> "DELETE";
            default -> "UPDATE";
        };
    }

    /** Turns "/api/admin/leaves/7/decide" into a human module name. */
    static String moduleFor(String path) {
        if (path == null) return "Other";
        String p = path.toLowerCase();
        if (p.startsWith("/api/admin/leaves") || p.startsWith("/api/leaves")) return "Leaves";
        if (p.startsWith("/api/admin/delivery-jobs") || p.startsWith("/api/logistics")) return "Logistics";
        if (p.startsWith("/api/admin/customers")) return "Customer Management";
        if (p.startsWith("/api/admin/employees")) return "Employees";
        if (p.startsWith("/api/admin/jobs") || p.startsWith("/api/jobs")) return "Jobs";
        if (p.startsWith("/api/admin/procurement-jobs")) return "Procurement";
        if (p.startsWith("/api/admin/accounts-jobs") || p.startsWith("/api/accounts")) return "Accounts";
        if (p.startsWith("/api/messages")) return "Messages";
        if (p.startsWith("/api/admin/suppliers")) return "Suppliers";
        if (p.startsWith("/api/admin")) return "Administration";
        if (p.startsWith("/api/sysadmin")) return "System Admin";
        if (p.startsWith("/api/store")) return "Store";
        if (p.startsWith("/api/inv")) return "Inventory";
        if (p.startsWith("/api/cm")) return "Customer Service";
        if (p.startsWith("/api/proc") || p.startsWith("/api/sales")) return "Procurement";
        if (p.startsWith("/api/worklogs")) return "Work Logs";
        if (p.startsWith("/api/dashboard")) return "Dashboard";
        return "Other";
    }

    private static String describe(String method, String path, int statusCode) {
        String verb = switch (actionFor(method)) {
            case "CREATE" -> "Created / submitted";
            case "DELETE" -> "Deleted";
            default -> "Updated";
        };
        String outcome = statusCode >= 400 ? " (refused, HTTP " + statusCode + ")" : "";
        return verb + " via " + path + outcome;
    }
}
