package com.micron.backend.service;

import com.micron.backend.dto.*;
import com.micron.backend.entity.*;
import com.micron.backend.repository.LeaveRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/**
 * Leave module. Any logged-in employee applies from their own portal
 * ("My Leaves"); only ADMIN and SYSTEM_ADMIN can approve or reject, and the
 * decision records who made it so the requester sees the approver's name.
 */
@Service
@RequiredArgsConstructor
public class LeaveService {

    private final LeaveRequestRepository leaveRepo;
    private final AuthService authService;
    private final MessageService messages;

    @Value("${app.leave.monthly-entitlement:2}")
    private int monthlyEntitlement;

    private Employee me() { return authService.currentEmployee(); }

    /* ==================== EMPLOYEE SIDE ==================== */

    /** My Leaves page: monthly balance, status counters and the full history. */
    public MyLeavesResponse myLeaves() {
        Employee me = me();
        LocalDate monthStart = LocalDate.now().withDayOfMonth(1);
        LocalDate monthEnd = monthStart.plusMonths(1).minusDays(1);

        double taken = 0;
        for (LeaveRequest l : leaveRepo.findForEmployeeOverlapping(me.getId(), monthStart, monthEnd)) {
            if (l.getStatus() == LeaveStatus.APPROVED) taken += daysInWindow(l, monthStart, monthEnd);
        }
        double remaining = Math.max(0, monthlyEntitlement - taken);

        List<LeaveDto> mine = leaveRepo.findByEmployeeIdOrderByCreatedAtDesc(me.getId())
                .stream().map(LeaveDto::of).toList();

        return new MyLeavesResponse(
                monthlyEntitlement, taken, remaining,
                leaveRepo.countByEmployeeIdAndStatus(me.getId(), LeaveStatus.PENDING),
                leaveRepo.countByEmployeeIdAndStatus(me.getId(), LeaveStatus.APPROVED),
                leaveRepo.countByEmployeeIdAndStatus(me.getId(), LeaveStatus.REJECTED),
                mine);
    }

    /** Submit a new leave request. Lands as PENDING for admin action. */
    @Transactional
    public LeaveDto apply(LeaveApplyRequest r) {
        Employee me = me();

        LeaveType type = parseType(r.leaveType());
        if (r.fromDate() == null) throw new IllegalArgumentException("From date is required");

        boolean half = Boolean.TRUE.equals(r.halfDay());
        LocalDate from = r.fromDate();
        // A half day is always one date, so ignore whatever the picker sent as "to".
        LocalDate to = half ? from : (r.toDate() != null ? r.toDate() : from);
        if (to.isBefore(from)) throw new IllegalArgumentException("To date cannot be before the from date");

        if (r.reason() == null || r.reason().isBlank())
            throw new IllegalArgumentException("A reason is required to apply for leave");

        for (LeaveRequest existing : leaveRepo.findForEmployeeOverlapping(me.getId(), from, to)) {
            if (existing.getStatus() == LeaveStatus.PENDING || existing.getStatus() == LeaveStatus.APPROVED)
                throw new IllegalArgumentException(
                        "You already have a " + existing.getStatus().name().toLowerCase()
                        + " leave request covering " + existing.getFromDate() + " to " + existing.getToDate());
        }

        LeaveRequest l = LeaveRequest.builder()
                .employee(me)
                .leaveType(type)
                .fromDate(from)
                .toDate(to)
                .halfDay(half)
                .reason(r.reason().trim())
                .contactDuringLeave(r.contactDuringLeave())
                .status(LeaveStatus.PENDING)
                .build();

        LeaveRequest saved = leaveRepo.save(l);
        if (saved.getEmployee() != null)
            messages.notifyAdmins("LEAVE", null,
                    "Leave request — " + saved.getEmployee().getFullName(),
                    MessageService.lines(
                            "Employee", saved.getEmployee().getFullName(),
                            "Type", saved.getLeaveType(),
                            "From", saved.getFromDate(),
                            "To", saved.getToDate(),
                            "Reason", saved.getReason()),
                    "/admin/leaves");
        return LeaveDto.of(saved);
    }

    /** Withdraw one of my own requests while it is still pending. */
    @Transactional
    public LeaveDto cancel(Long id) {
        LeaveRequest l = get(id);
        if (!l.getEmployee().getId().equals(me().getId()))
            throw new IllegalArgumentException("You can only cancel your own leave requests");
        if (l.getStatus() != LeaveStatus.PENDING)
            throw new IllegalArgumentException("Only pending requests can be cancelled");
        l.setStatus(LeaveStatus.CANCELLED);
        return LeaveDto.of(leaveRepo.save(l));
    }

    /* ==================== ADMIN SIDE ==================== */

    /**
     * Admin / System Admin leave console.
     *
     * @param q      free-text search over employee name, department, type or reason
     * @param status optional status filter; blank or "ALL" returns everything
     */
    public AdminLeavesResponse adminLeaves(String q, String status) {
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        LocalDate today = LocalDate.now();

        List<LeaveDto> onLeaveToday = leaveRepo.findCoveringDay(LeaveStatus.APPROVED, today)
                .stream().map(LeaveDto::of).toList();

        List<LeaveDto> all = leaveRepo.findAllByOrderByCreatedAtDesc()
                .stream().map(LeaveDto::of).toList();

        String wanted = status == null ? "" : status.trim().toUpperCase();
        String needle = q == null ? "" : q.trim().toLowerCase();

        List<LeaveDto> filtered = new ArrayList<>();
        for (LeaveDto l : all) {
            if (!wanted.isEmpty() && !"ALL".equals(wanted) && !wanted.equals(l.status())) continue;
            if (!needle.isEmpty() && !matches(l, needle)) continue;
            filtered.add(l);
        }

        return new AdminLeavesResponse(
                leaveRepo.countByStatus(LeaveStatus.PENDING),
                leaveRepo.countByStatusAndDecidedAtAfter(LeaveStatus.APPROVED, monthStart),
                leaveRepo.countByStatusAndDecidedAtAfter(LeaveStatus.REJECTED, monthStart),
                onLeaveToday.size(),
                onLeaveToday,
                filtered);
    }

    /* ==================== REMAINING LEAVES (yearly entitlement) ====================
     * Admin > Leaves shows what each employee has left for the year:
     *   casual 7 · medical 7 · maternity 84 · parents 3
     * SHORT leave, ANNUAL and NO_PAY carry no fixed entitlement — short leaves
     * and half days are still counted and reported separately, because they are
     * deducted in fractions of a day.
     * ============================================================================= */

    /** Yearly entitlement per leave type. Types absent from the map are untracked. */
    private static final java.util.Map<LeaveType, Double> YEARLY_ENTITLEMENT =
            java.util.Map.of(
                    LeaveType.CASUAL,    7.0,
                    LeaveType.MEDICAL,   7.0,
                    LeaveType.MATERNITY, 84.0,
                    LeaveType.PARENTS,   3.0);

    /** The types that get an entitlement row, in the order the screen shows them. */
    private static final List<LeaveType> TRACKED_TYPES =
            List.of(LeaveType.CASUAL, LeaveType.MEDICAL, LeaveType.MATERNITY, LeaveType.PARENTS);

    /**
     * Remaining leaves for every employee who has ever applied, for one year.
     *
     * @param year  the year to report on, or null for the current one
     * @param q     optional search over employee name, department or designation
     */
    public List<LeaveBalanceRow> balances(Integer year, String q) {
        int yr = year == null ? LocalDate.now().getYear() : year;
        LocalDate yearStart = LocalDate.of(yr, 1, 1);
        LocalDate yearEnd = LocalDate.of(yr, 12, 31);
        String needle = q == null ? "" : q.trim().toLowerCase();

        /* Group this year's requests by employee. Only employees with history
           appear — an employee with no requests has nothing to report on. */
        java.util.Map<Long, List<LeaveRequest>> byEmployee = new java.util.LinkedHashMap<>();
        for (LeaveRequest l : leaveRepo.findAllByOrderByCreatedAtDesc()) {
            if (l.getEmployee() == null) continue;
            if (l.getFromDate() == null || l.getToDate() == null) continue;
            if (l.getToDate().isBefore(yearStart) || l.getFromDate().isAfter(yearEnd)) continue;
            byEmployee.computeIfAbsent(l.getEmployee().getId(), k -> new ArrayList<>()).add(l);
        }

        List<LeaveBalanceRow> rows = new ArrayList<>();
        for (java.util.Map.Entry<Long, List<LeaveRequest>> e : byEmployee.entrySet()) {
            List<LeaveRequest> mine = e.getValue();
            Employee emp = mine.get(0).getEmployee();

            if (!needle.isEmpty()) {
                String hay = (nz(emp.getFullName()) + " "
                        + (emp.getDepartment() != null ? nz(emp.getDepartment().getDepartmentName()) : "")
                        + " " + nz(emp.getDesignation())).toLowerCase();
                if (!hay.contains(needle)) continue;
            }

            List<LeaveBalanceRow.TypeBalance> balances = new ArrayList<>();
            double totalEntitled = 0, totalTaken = 0, totalRemaining = 0, pending = 0;

            for (LeaveType t : TRACKED_TYPES) {
                double entitled = YEARLY_ENTITLEMENT.getOrDefault(t, 0.0);
                double taken = sumDays(mine, t, LeaveStatus.APPROVED, yearStart, yearEnd);
                double pend = sumDays(mine, t, LeaveStatus.PENDING, yearStart, yearEnd);
                double remaining = Math.max(0, entitled - taken - pend);
                balances.add(new LeaveBalanceRow.TypeBalance(
                        t.name(), entitled, taken, pend, remaining, true));
                totalEntitled += entitled;
                totalTaken += taken;
                totalRemaining += remaining;
                pending += pend;
            }

            /* Untracked types are still listed so nothing is hidden, just with
               entitlementTracked = false and no entitlement figure. */
            for (LeaveType t : List.of(LeaveType.SHORT, LeaveType.ANNUAL, LeaveType.NO_PAY)) {
                double taken = sumDays(mine, t, LeaveStatus.APPROVED, yearStart, yearEnd);
                double pend = sumDays(mine, t, LeaveStatus.PENDING, yearStart, yearEnd);
                balances.add(new LeaveBalanceRow.TypeBalance(t.name(), 0, taken, pend, 0, false));
                pending += pend;
            }

            double shortDays = sumDays(mine, LeaveType.SHORT, LeaveStatus.APPROVED, yearStart, yearEnd);
            double halfDays = mine.stream()
                    .filter(l -> l.isHalfDay() && l.getStatus() == LeaveStatus.APPROVED)
                    .count();

            rows.add(new LeaveBalanceRow(
                    emp.getId(), emp.getFullName(),
                    emp.getDepartment() != null ? emp.getDepartment().getDepartmentName() : null,
                    emp.getDesignation(), yr, balances,
                    totalEntitled, totalTaken, totalRemaining, pending, shortDays, halfDays));
        }

        rows.sort(java.util.Comparator.comparing(LeaveBalanceRow::employeeName,
                java.util.Comparator.nullsLast(String::compareToIgnoreCase)));
        return rows;
    }

    /** Approved/pending days of one leave type that fall inside the year. */
    private double sumDays(List<LeaveRequest> rows, LeaveType type, LeaveStatus status,
                           LocalDate from, LocalDate to) {
        double total = 0;
        for (LeaveRequest l : rows) {
            if (l.getLeaveType() != type || l.getStatus() != status) continue;
            total += daysInWindow(l, from, to);
        }
        return total;
    }

    private static String nz(String v) { return v == null ? "" : v; }

    /** Approve or reject a pending request, stamping who decided it. */
    @Transactional
    public LeaveDto decide(Long id, LeaveDecisionRequest r) {
        LeaveRequest l = get(id);
        if (l.getStatus() != LeaveStatus.PENDING)
            throw new IllegalArgumentException("This request was already " + l.getStatus().name().toLowerCase());

        String action = r.action() == null ? "" : r.action().trim().toUpperCase();
        LeaveStatus decision = switch (action) {
            case "APPROVE", "APPROVED" -> LeaveStatus.APPROVED;
            case "REJECT", "REJECTED"  -> LeaveStatus.REJECTED;
            default -> throw new IllegalArgumentException("Action must be APPROVE or REJECT");
        };

        Employee approver = me();
        l.setStatus(decision);
        l.setDecidedBy(approver);
        l.setDecidedByName(approver.getFullName());
        l.setDecidedAt(LocalDateTime.now());
        l.setDecisionRemarks(r.remarks());
        LeaveRequest saved = leaveRepo.save(l);
        if (saved.getEmployee() != null)
            messages.notifyEmployee(saved.getEmployee(), "LEAVE", null,
                    "Leave " + (decision == LeaveStatus.APPROVED ? "approved" : "rejected")
                            + " — " + saved.getFromDate() + (saved.getToDate() != null && !saved.getToDate().equals(saved.getFromDate()) ? " to " + saved.getToDate() : ""),
                    MessageService.lines(
                            "Decision", decision == LeaveStatus.APPROVED ? "Approved" : "Rejected",
                            "Decided by", approver.getFullName(),
                            "Type", saved.getLeaveType(),
                            "From", saved.getFromDate(),
                            "To", saved.getToDate(),
                            "Remarks", saved.getDecisionRemarks()),
                    "portal:leaves");
        return LeaveDto.of(saved);
    }

    /* ==================== HELPERS ==================== */

    public LeaveRequest get(Long id) {
        return leaveRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Leave request not found: " + id));
    }

    private static boolean matches(LeaveDto l, String needle) {
        return contains(l.employeeName(), needle)
                || contains(l.department(), needle)
                || contains(l.designation(), needle)
                || contains(l.leaveType(), needle)
                || contains(l.status(), needle)
                || contains(l.reason(), needle);
    }

    private static boolean contains(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    private static LeaveType parseType(String v) {
        try {
            return LeaveType.valueOf(v == null ? "" : v.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid leave type: " + v);
        }
    }

    /** Days of this request that fall inside [from, to] - used for the monthly balance. */
    private static double daysInWindow(LeaveRequest l, LocalDate from, LocalDate to) {
        LocalDate s = l.getFromDate().isBefore(from) ? from : l.getFromDate();
        LocalDate e = l.getToDate().isAfter(to) ? to : l.getToDate();
        if (e.isBefore(s)) return 0;
        if (l.isHalfDay()) return 0.5;
        return ChronoUnit.DAYS.between(s, e) + 1;
    }
}
