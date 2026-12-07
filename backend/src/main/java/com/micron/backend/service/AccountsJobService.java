package com.micron.backend.service;

import com.micron.backend.dto.AccountsJobDto;
import com.micron.backend.dto.AccountsJobRequest;
import com.micron.backend.entity.*;
import com.micron.backend.repository.AccountsJobRepository;
import com.micron.backend.repository.EmployeeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

/**
 * Accounts jobs. Admin / System Admin create and assign them
 * (/api/admin/accounts-jobs); the assigned accounts officer works them from
 * "My Jobs" on the Accounts portal (/api/accounts/jobs). Every hand-over and
 * every completion / rejection is also written as a message.
 */
@Service
@RequiredArgsConstructor
public class AccountsJobService {

    public static final Set<String> JOB_TYPES = Set.of(
            "INVOICE", "PAYMENT_FOLLOW_UP", "PAYMENT", "RECONCILIATION", "STOCK_VALUATION", "REPORT", "OTHER");

    private final AccountsJobRepository jobRepo;
    private final EmployeeRepository employeeRepo;
    private final AuthService authService;
    private final MessageService messages;

    private Employee me() { return authService.currentEmployee(); }

    /* ==================== ADMIN SIDE ==================== */

    public List<AccountsJobDto> allJobs() {
        return jobRepo.findAllByOrderByCreatedAtDesc().stream().map(AccountsJobDto::of).toList();
    }

    @Transactional
    public AccountsJobDto createJob(AccountsJobRequest r) {
        AccountsJob j = new AccountsJob();
        j.setJobNo(QuotationService.nextNo(jobRepo::existsByJobNo, "ACJ", jobRepo.count()));
        Employee from = currentOrNull();
        j.setRequestedByName(from != null ? from.getFullName() : null);
        j.setRequestedById(from != null ? from.getId() : null);
        j.setSource(r.source() != null && r.source().equalsIgnoreCase("SYSTEM_ADMIN") ? "SYSTEM_ADMIN" : "ADMIN");
        applyAdmin(j, r);
        if (j.getTitle() == null || j.getTitle().isBlank())
            throw new IllegalArgumentException("Job title is required");
        AccountsJob saved = jobRepo.save(j);
        notifyAssigned(null, saved);
        return AccountsJobDto.of(saved);
    }

    @Transactional
    public AccountsJobDto updateJob(Long id, AccountsJobRequest r) {
        AccountsJob j = get(id);
        Long before = j.getAssignedTo() != null ? j.getAssignedTo().getId() : null;
        applyAdmin(j, r);
        if (r.status() != null) applyStatus(j, r.status());
        AccountsJob saved = jobRepo.save(j);
        notifyAssigned(before, saved);
        return AccountsJobDto.of(saved);
    }

    @Transactional
    public AccountsJobDto assign(Long id, Long employeeId) {
        AccountsJob j = get(id);
        Long before = j.getAssignedTo() != null ? j.getAssignedTo().getId() : null;
        j.setAssignedTo(employee(employeeId));
        if (j.getStatus() == ProcurementJobStatus.REJECTED) {
            j.setStatus(ProcurementJobStatus.PENDING);
            j.setRejectReason(null);
        }
        AccountsJob saved = jobRepo.save(j);
        notifyAssigned(before, saved);
        return AccountsJobDto.of(saved);
    }

    @Transactional
    public void deleteJob(Long id) { jobRepo.delete(get(id)); }

    /* ==================== MY JOBS (accounts officer) ==================== */

    public List<AccountsJobDto> myJobs() {
        return jobRepo.findByAssignedToIdOrderByCreatedAtDesc(me().getId()).stream().map(AccountsJobDto::of).toList();
    }

    @Transactional
    public AccountsJobDto updateMyJob(Long id, AccountsJobRequest r) {
        AccountsJob j = mine(id);
        if (j.getStatus() == ProcurementJobStatus.REJECTED)
            throw new IllegalArgumentException("A rejected job can no longer be updated");
        if (j.getStatus() == ProcurementJobStatus.COMPLETED)
            throw new IllegalArgumentException("This job is completed - ask an admin to reopen it");

        if (r.workNotes() != null) j.setWorkNotes(r.workNotes());
        if (r.completionNotes() != null) j.setCompletionNotes(r.completionNotes());

        if (Boolean.TRUE.equals(r.draft())) {
            j.setDraft(true);
            if (j.getStatus() == ProcurementJobStatus.PENDING) {
                j.setStatus(ProcurementJobStatus.IN_PROGRESS);
                if (j.getStartedAt() == null) j.setStartedAt(LocalDateTime.now());
            }
        } else {
            j.setDraft(false);
            if (r.status() != null) applyStatus(j, r.status());
        }
        AccountsJob saved = jobRepo.save(j);
        if (saved.getStatus() == ProcurementJobStatus.COMPLETED) {
            notifyRequester(saved, saved.getJobNo() + " completed — " + saved.getTitle(),
                    MessageService.lines("Completed by", saved.getAssignedTo().getFullName(),
                            "Completion notes", saved.getCompletionNotes(), "Work notes", saved.getWorkNotes()));
        }
        return AccountsJobDto.of(saved);
    }

    @Transactional
    public AccountsJobDto reject(Long id, String reason) {
        if (reason == null || reason.isBlank())
            throw new IllegalArgumentException("A reason is required to reject this job");
        AccountsJob j = mine(id);
        if (j.getStatus() == ProcurementJobStatus.COMPLETED)
            throw new IllegalArgumentException("A completed job cannot be rejected");
        j.setStatus(ProcurementJobStatus.REJECTED);
        j.setRejectReason(reason.trim());
        j.setDraft(false);
        AccountsJob saved = jobRepo.save(j);
        notifyRequester(saved, saved.getJobNo() + " sent back — " + saved.getTitle(),
                MessageService.lines("Sent back by", saved.getAssignedTo().getFullName(), "Reason", saved.getRejectReason()));
        return AccountsJobDto.of(saved);
    }

    /* ==================== HELPERS ==================== */

    public AccountsJob get(Long id) {
        return jobRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Accounts job not found: " + id));
    }

    private AccountsJob mine(Long id) {
        AccountsJob j = get(id);
        if (j.getAssignedTo() == null || !j.getAssignedTo().getId().equals(me().getId()))
            throw new IllegalArgumentException("This job is not assigned to you");
        return j;
    }

    private void notifyAssigned(Long before, AccountsJob j) {
        messages.jobAssignedIfChanged(before, j.getAssignedTo(), "ACCOUNTS", j.getJobNo(), j.getTitle(),
                MessageService.lines(
                        "Job type", label(j.getJobType()),
                        "Priority", j.getPriority(),
                        "Due date", j.getDueDate(),
                        "Customer", j.getCustomerName(),
                        "Reference", j.getReference(),
                        "Amount", j.getAmount() != null ? "LKR " + j.getAmount().toPlainString() : null,
                        "Given by", j.getRequestedByName(),
                        "Instructions", j.getDescription()));
    }

    private void notifyRequester(AccountsJob j, String subject, String body) {
        if (j.getRequestedById() == null) return;
        employeeRepo.findById(j.getRequestedById()).ifPresent(to ->
                messages.jobUpdate(to, "ACCOUNTS", j.getJobNo(), subject, body, "/admin/accounts-jobs"));
    }

    private void applyAdmin(AccountsJob j, AccountsJobRequest r) {
        if (r.title() != null)        j.setTitle(r.title().trim());
        if (r.jobType() != null)      j.setJobType(parseType(r.jobType()));
        if (r.customerName() != null) j.setCustomerName(r.customerName().isBlank() ? null : r.customerName().trim());
        if (r.reference() != null)    j.setReference(r.reference().isBlank() ? null : r.reference().trim());
        if (r.amount() != null)       j.setAmount(r.amount());
        if (r.description() != null)  j.setDescription(r.description());
        if (r.priority() != null)     j.setPriority(parsePriority(r.priority()));
        if (r.dueDate() != null)      j.setDueDate(r.dueDate());
        if (r.assignEmployeeId() != null) j.setAssignedTo(employee(r.assignEmployeeId()));
    }

    private static void applyStatus(AccountsJob j, String v) {
        ProcurementJobStatus s;
        try { s = ProcurementJobStatus.valueOf(v.trim().toUpperCase()); }
        catch (IllegalArgumentException e) { throw new IllegalArgumentException("Invalid job status: " + v); }
        j.setStatus(s);
        if (s == ProcurementJobStatus.IN_PROGRESS && j.getStartedAt() == null) j.setStartedAt(LocalDateTime.now());
        if (s == ProcurementJobStatus.COMPLETED) {
            if (j.getStartedAt() == null) j.setStartedAt(LocalDateTime.now());
            j.setCompletedAt(LocalDateTime.now());
            j.setDraft(false);
        } else {
            j.setCompletedAt(null);
        }
        if (s != ProcurementJobStatus.REJECTED) j.setRejectReason(null);
    }

    private static String parseType(String v) {
        String t = v.trim().toUpperCase();
        if (t.isEmpty()) return "OTHER";
        if (!JOB_TYPES.contains(t)) throw new IllegalArgumentException("Invalid job type: " + v);
        return t;
    }

    private static String label(String type) {
        if (type == null) return null;
        String s = type.replace('_', ' ').toLowerCase();
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    private static Priority parsePriority(String v) {
        if (v == null || v.isBlank()) return Priority.MEDIUM;
        try { return Priority.valueOf(v.trim().toUpperCase()); }
        catch (IllegalArgumentException e) { return Priority.MEDIUM; }
    }

    private Employee employee(Long id) {
        return employeeRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Employee not found: " + id));
    }

    private Employee currentOrNull() {
        try { return me(); } catch (RuntimeException e) { return null; }
    }
}
