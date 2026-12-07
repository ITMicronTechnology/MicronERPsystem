package com.micron.backend.service;

import com.micron.backend.dto.ProcurementJobDto;
import com.micron.backend.dto.ProcurementJobRequest;
import com.micron.backend.entity.*;
import com.micron.backend.repository.ClientRepository;
import com.micron.backend.repository.EmployeeRepository;
import com.micron.backend.repository.ProcurementJobRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

/**
 * Procurement jobs. Admin / System Admin create and assign them
 * (/api/admin/procurement-jobs); the assigned officer works them from
 * "My Jobs" on the procurement portal (/api/proc/jobs). Same shape as the
 * Logistics delivery jobs.
 */
@Service
@RequiredArgsConstructor
public class ProcurementJobService {

    public static final Set<String> JOB_TYPES = Set.of(
            "QUOTATION", "KEY_CUSTOMER_QUOTATION", "EMAIL_POST_QUOTATION",
            "TENDER", "PURCHASE_ORDER", "BID_BOND", "SOURCING", "OTHER");

    private final ProcurementJobRepository jobRepo;
    private final EmployeeRepository employeeRepo;
    private final ClientRepository clientRepo;
    private final AuthService authService;
    private final MessageService messages;

    private Employee me() { return authService.currentEmployee(); }

    /* ==================== ADMIN SIDE ==================== */

    public List<ProcurementJobDto> allJobs() {
        return jobRepo.findAllByOrderByCreatedAtDesc().stream().map(ProcurementJobDto::of).toList();
    }

    @Transactional
    public ProcurementJobDto createJob(ProcurementJobRequest r) {
        ProcurementJob j = new ProcurementJob();
        j.setJobNo(QuotationService.nextNo(jobRepo::existsByJobNo, "PRJ", jobRepo.count()));
        j.setRequestedByName(requester());
        j.setSource(parseSource(r.source()));
        applyAdmin(j, r);
        if (j.getTitle() == null || j.getTitle().isBlank())
            throw new IllegalArgumentException("Job title is required");
        ProcurementJob saved = jobRepo.save(j);
        notifyAssigned(null, saved);
        return ProcurementJobDto.of(saved);
    }

    @Transactional
    public ProcurementJobDto updateJob(Long id, ProcurementJobRequest r) {
        ProcurementJob j = get(id);
        Long before = j.getAssignedTo() != null ? j.getAssignedTo().getId() : null;
        applyAdmin(j, r);
        if (r.source() != null) j.setSource(parseSource(r.source()));
        if (r.status() != null) applyStatus(j, r.status());
        ProcurementJob saved = jobRepo.save(j);
        notifyAssigned(before, saved);
        return ProcurementJobDto.of(saved);
    }

    /** Hand the job to an officer - it appears in their My Jobs. A rejected job goes back to pending. */
    @Transactional
    public ProcurementJobDto assign(Long id, Long employeeId) {
        ProcurementJob j = get(id);
        Long before = j.getAssignedTo() != null ? j.getAssignedTo().getId() : null;
        j.setAssignedTo(employee(employeeId));
        if (j.getStatus() == ProcurementJobStatus.REJECTED) {
            j.setStatus(ProcurementJobStatus.PENDING);
            j.setRejectReason(null);
        }
        ProcurementJob saved = jobRepo.save(j);
        notifyAssigned(before, saved);
        return ProcurementJobDto.of(saved);
    }

    @Transactional
    public void deleteJob(Long id) { jobRepo.delete(get(id)); }

    /* ==================== MY JOBS (officer) ==================== */

    /** Everything assigned to me, drafts and completed included - the page splits it. */
    public List<ProcurementJobDto> myJobs() {
        return jobRepo.findByAssignedToIdOrderByCreatedAtDesc(me().getId()).stream().map(ProcurementJobDto::of).toList();
    }

    /** Officer records work on one of their own jobs, saves a draft or marks it completed. */
    @Transactional
    public ProcurementJobDto updateMyJob(Long id, ProcurementJobRequest r) {
        ProcurementJob j = mine(id);
        if (j.getStatus() == ProcurementJobStatus.REJECTED)
            throw new IllegalArgumentException("A rejected job can no longer be updated");
        if (j.getStatus() == ProcurementJobStatus.COMPLETED)
            throw new IllegalArgumentException("This job is completed - ask an admin to reopen it");

        if (r.workNotes() != null)       j.setWorkNotes(r.workNotes());
        if (r.supplierName() != null)    j.setSupplierName(r.supplierName());
        if (r.quotedAmount() != null)    j.setQuotedAmount(r.quotedAmount());
        if (r.linkedReference() != null) j.setLinkedReference(r.linkedReference());
        if (r.completionNotes() != null) j.setCompletionNotes(r.completionNotes());

        if (Boolean.TRUE.equals(r.draft())) {
            // A draft keeps the work but does not move the job on.
            j.setDraft(true);
            if (j.getStatus() == ProcurementJobStatus.PENDING) {
                j.setStatus(ProcurementJobStatus.IN_PROGRESS);
                if (j.getStartedAt() == null) j.setStartedAt(LocalDateTime.now());
            }
        } else {
            j.setDraft(false);
            if (r.status() != null) applyStatus(j, r.status());
        }
        ProcurementJob saved = jobRepo.save(j);
        if (saved.getStatus() == ProcurementJobStatus.COMPLETED)
            notifyRequester(saved, saved.getJobNo() + " completed — " + saved.getTitle(),
                    MessageService.lines("Completed by", saved.getAssignedTo().getFullName(),
                            "Reference produced", saved.getLinkedReference(), "Supplier", saved.getSupplierName(),
                            "Quoted amount", saved.getQuotedAmount(), "Completion notes", saved.getCompletionNotes()));
        return ProcurementJobDto.of(saved);
    }

    /** Send a job back to the admin. The reason is mandatory. */
    @Transactional
    public ProcurementJobDto reject(Long id, String reason) {
        if (reason == null || reason.isBlank())
            throw new IllegalArgumentException("A reason is required to reject this job");
        ProcurementJob j = mine(id);
        if (j.getStatus() == ProcurementJobStatus.COMPLETED)
            throw new IllegalArgumentException("A completed job cannot be rejected");
        j.setStatus(ProcurementJobStatus.REJECTED);
        j.setRejectReason(reason.trim());
        j.setDraft(false);
        ProcurementJob saved = jobRepo.save(j);
        notifyRequester(saved, saved.getJobNo() + " sent back — " + saved.getTitle(),
                MessageService.lines("Sent back by", saved.getAssignedTo().getFullName(), "Reason", saved.getRejectReason()));
        return ProcurementJobDto.of(saved);
    }

    /* ==================== HELPERS ==================== */

    public ProcurementJob get(Long id) {
        return jobRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Procurement job not found: " + id));
    }

    private ProcurementJob mine(Long id) {
        ProcurementJob j = get(id);
        Employee me = me();
        if (j.getAssignedTo() == null || !j.getAssignedTo().getId().equals(me.getId()))
            throw new IllegalArgumentException("This job is not assigned to you");
        return j;
    }

    private void applyAdmin(ProcurementJob j, ProcurementJobRequest r) {
        if (r.title() != null)             j.setTitle(r.title().trim());
        if (r.jobType() != null)           j.setJobType(parseType(r.jobType()));
        if (r.description() != null)       j.setDescription(r.description());
        if (r.itemDetails() != null)       j.setItemDetails(r.itemDetails());
        if (r.quantity() != null)          j.setQuantity(r.quantity());
        if (r.customerReference() != null) j.setCustomerReference(r.customerReference());
        if (r.priority() != null)          j.setPriority(parsePriority(r.priority()));
        if (r.dueDate() != null)           j.setDueDate(r.dueDate());
        if (r.customerId() != null) {
            Client c = clientRepo.findById(r.customerId())
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + r.customerId()));
            j.setClient(c);
            if (r.customerName() == null || r.customerName().isBlank()) j.setCustomerName(c.getCustomerName());
        }
        if (r.customerName() != null)      j.setCustomerName(r.customerName().isBlank() ? null : r.customerName().trim());
        if (r.assignEmployeeId() != null)  j.setAssignedTo(employee(r.assignEmployeeId()));
    }

    private static void applyStatus(ProcurementJob j, String v) {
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

    private String requester() {
        try { return me().getFullName(); } catch (RuntimeException e) { return null; }
    }

    private static String parseSource(String v) {
        return v != null && v.trim().equalsIgnoreCase("SYSTEM_ADMIN") ? "SYSTEM_ADMIN" : "ADMIN";
    }

    private static String parseType(String v) {
        String t = v.trim().toUpperCase();
        if (t.isEmpty()) return "OTHER";
        if (!JOB_TYPES.contains(t)) throw new IllegalArgumentException("Invalid job type: " + v);
        return t;
    }

    private static Priority parsePriority(String v) {
        if (v == null || v.isBlank()) return Priority.MEDIUM;
        try { return Priority.valueOf(v.trim().toUpperCase()); }
        catch (IllegalArgumentException e) { return Priority.MEDIUM; }
    }

    private void notifyAssigned(Long before, ProcurementJob j) {
        messages.jobAssignedIfChanged(before, j.getAssignedTo(), "PROCUREMENT", j.getJobNo(), j.getTitle(),
                MessageService.lines(
                        "Job type", j.getJobType(),
                        "Priority", j.getPriority(),
                        "Due date", j.getDueDate(),
                        "Customer", j.getCustomerName(),
                        "Customer reference", j.getCustomerReference(),
                        "Items", j.getItemDetails(),
                        "Quantity", j.getQuantity(),
                        "Given by", j.getRequestedByName(),
                        "Instructions", j.getDescription()));
    }

    /** The admin who gave the job, matched by name (procurement jobs keep the name only). */
    private void notifyRequester(ProcurementJob j, String subject, String body) {
        if (j.getRequestedByName() == null) return;
        employeeRepo.findAll().stream()
                .filter(e -> j.getRequestedByName().equals(e.getFullName()))
                .findFirst()
                .ifPresent(to -> messages.jobUpdate(to, "PROCUREMENT", j.getJobNo(), subject, body, "/admin/procurement-jobs"));
    }

    private Employee employee(Long id) {
        return employeeRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Employee not found: " + id));
    }
}
