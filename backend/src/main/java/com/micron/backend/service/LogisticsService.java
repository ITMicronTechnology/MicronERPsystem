package com.micron.backend.service;

import com.micron.backend.dto.*;
import com.micron.backend.entity.*;
import com.micron.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Logistics department: delivery jobs, the officer's queue, emergency jobs,
 * daily mileage and the dashboard behind them.
 *
 * Jobs reach an officer three ways - Admin / System Admin assign them, the IT
 * department sends a product out for warranty, or the officer logs an
 * emergency job they took directly.
 */
@Service
@RequiredArgsConstructor
public class LogisticsService {

    private final DeliveryJobRepository jobRepo;
    private final DailyMileageRepository mileageRepo;
    private final EmployeeRepository employeeRepo;
    private final ClientRepository clientRepo;
    private final TodoRepository todoRepo;
    private final AuthService authService;

    @Value("${app.job.late-warn-hours:1}")
    private int warnHours;

    @Value("${app.job.late-danger-hours:4}")
    private int dangerHours;

    private Employee me() { return authService.currentEmployee(); }

    private DeliveryJobDto dto(DeliveryJob j) { return DeliveryJobDto.of(j, warnHours, dangerHours); }

    /* ==================== DASHBOARD ==================== */

    /**
     * @param period WEEK, MONTH, YEAR or ALL (default). It scopes the delivery
     *               figures and the pending card list -- completed jobs by when
     *               they were closed, open jobs by when they were raised, so
     *               both sides of the completion rate describe the same window.
     *
     *               newFromAdminOrIt is deliberately NOT windowed: it drives
     *               the live badge in the sidebar, which must keep counting
     *               everything waiting whatever the dashboard is showing.
     */
    public LogisticsDashboardResponse dashboard(String period) {
        Employee me = me();
        List<DeliveryJob> mine = jobRepo.findByDeliveryOfficerIdOrderByCreatedAtDesc(me.getId());
        LocalDate today = LocalDate.now();

        String window = ReportPeriod.normalise(period);
        LocalDateTime from = ReportPeriod.startOf(window);

        long pending = 0, completed = 0, late = 0, todayCompleted = 0, todayPending = 0, fresh = 0;
        List<DeliveryJobDto> pendingList = new ArrayList<>();

        for (DeliveryJob j : mine) {
            if (j.isDraft()) continue;
            DeliveryJobDto d = dto(j);

            if (j.getStatus() == DeliveryJobStatus.COMPLETED) {
                if (j.getCompletedAt() != null && j.getCompletedAt().toLocalDate().equals(today)) todayCompleted++;
                if (inWindow(j.getCompletedAt(), from)) completed++;
            } else if (j.getStatus() != DeliveryJobStatus.REJECTED) {
                if (j.getCreatedAt() != null && j.getCreatedAt().toLocalDate().equals(today)) todayPending++;

                // Always all-time -- this one feeds the sidebar badge.
                if (j.getSource() == DeliveryJobSource.ADMIN
                        || j.getSource() == DeliveryJobSource.SYSTEM_ADMIN
                        || j.getSource() == DeliveryJobSource.IT_DEPARTMENT) fresh++;

                if (inWindow(j.getCreatedAt(), from)) {
                    pending++;
                    pendingList.add(d);
                    if (d.latePercent() > 0) late++;
                }
            }
        }

        // Worst-ageing first, so the reddest card is at the top.
        pendingList.sort((a, b) -> Long.compare(b.hoursOpen(), a.hoursOpen()));

        return new LogisticsDashboardResponse(
                pending, completed, late, todayCompleted, todayPending, fresh,
                pendingList,
                todoRepo.findByEmployeeIdOrderByCreatedAtDesc(me.getId()),
                monthlyGraph(mine),
                window);
    }

    /** null `from` means ALL -- no cut-off. A job with no date is excluded. */
    private static boolean inWindow(LocalDateTime at, LocalDateTime from) {
        if (from == null) return true;
        return at != null && !at.isBefore(from);
    }

    /** Last 6 calendar months of completed vs still-open jobs. */
    private List<LogisticsDashboardResponse.MonthPoint> monthlyGraph(List<DeliveryJob> jobs) {
        DateTimeFormatter label = DateTimeFormatter.ofPattern("MMM yyyy");
        LocalDate firstOfThisMonth = LocalDate.now().withDayOfMonth(1);

        Map<LocalDate, long[]> byMonth = new LinkedHashMap<>();
        for (int i = 5; i >= 0; i--) byMonth.put(firstOfThisMonth.minusMonths(i), new long[2]);

        for (DeliveryJob j : jobs) {
            if (j.isDraft() || j.getCreatedAt() == null) continue;
            boolean done = j.getStatus() == DeliveryJobStatus.COMPLETED;
            LocalDateTime when = done && j.getCompletedAt() != null ? j.getCompletedAt() : j.getCreatedAt();
            long[] slot = byMonth.get(when.toLocalDate().withDayOfMonth(1));
            if (slot == null) continue;
            if (done) slot[0]++;
            else if (j.getStatus() != DeliveryJobStatus.REJECTED) slot[1]++;
        }

        List<LogisticsDashboardResponse.MonthPoint> out = new ArrayList<>();
        byMonth.forEach((m, v) -> out.add(
                new LogisticsDashboardResponse.MonthPoint(m.format(label), v[0], v[1])));
        return out;
    }

    /* ==================== MY JOBS ==================== */

    /** Everything assigned to me, drafts included - the page splits it into tabs. */
    public List<DeliveryJobDto> myJobs() {
        return jobRepo.findByDeliveryOfficerIdOrderByCreatedAtDesc(me().getId())
                .stream().map(this::dto).toList();
    }

    /** Log an emergency job the officer received directly. */
    @Transactional
    public DeliveryJobDto createEmergency(DeliveryJobRequest r) {
        Employee me = me();
        DeliveryJob j = new DeliveryJob();
        j.setJobNo(nextJobNo());
        j.setDeliveryOfficer(me);
        j.setSource(DeliveryJobSource.EMERGENCY);
        j.setRequestedByName(me.getFullName());
        apply(j, r);
        if (j.getCustomerName() == null || j.getCustomerName().isBlank())
            throw new IllegalArgumentException("Customer is required");
        return dto(jobRepo.save(j));
    }

    /**
     * Officer updates one of their own jobs - progress, delay reasons,
     * handover time, or saving it as a draft.
     */
    @Transactional
    public DeliveryJobDto updateMyJob(Long id, DeliveryJobRequest r) {
        DeliveryJob j = get(id);
        Employee me = me();
        if (j.getDeliveryOfficer() == null || !j.getDeliveryOfficer().getId().equals(me.getId()))
            throw new IllegalArgumentException("This job is not assigned to you");
        if (j.getStatus() == DeliveryJobStatus.REJECTED)
            throw new IllegalArgumentException("A rejected job can no longer be updated");
        apply(j, r);
        return dto(jobRepo.save(j));
    }

    /** Reject a job. The reason is mandatory - without it the job stays put. */
    @Transactional
    public DeliveryJobDto reject(Long id, String reason) {
        if (reason == null || reason.isBlank())
            throw new IllegalArgumentException("A reason is required to reject this job");

        DeliveryJob j = get(id);
        Employee me = me();
        if (j.getDeliveryOfficer() == null || !j.getDeliveryOfficer().getId().equals(me.getId()))
            throw new IllegalArgumentException("This job is not assigned to you");
        if (j.getStatus() == DeliveryJobStatus.COMPLETED)
            throw new IllegalArgumentException("A completed job cannot be rejected");

        j.setStatus(DeliveryJobStatus.REJECTED);
        j.setRejectReason(reason.trim());
        j.setDraft(false);
        return dto(jobRepo.save(j));
    }

    /* ==================== DAILY MILEAGE ==================== */

    public List<DailyMileage> myMileage() {
        return mileageRepo.findByEmployeeIdOrderByDayDesc(me().getId());
    }

    /** One row per officer per day: posting the same day again updates it. */
    @Transactional
    public DailyMileage saveMileage(MileageRequest r) {
        Employee me = me();
        LocalDate day = r.day() != null ? r.day() : LocalDate.now();

        DailyMileage m = mileageRepo.findByEmployeeIdAndDay(me.getId(), day)
                .orElseGet(() -> DailyMileage.builder().employee(me).day(day).build());

        if (r.startKm() != null && r.startKm() < 0) throw new IllegalArgumentException("Start Km cannot be negative");
        if (r.endKm() != null && r.endKm() < 0) throw new IllegalArgumentException("End Km cannot be negative");

        if (r.startKm() != null) m.setStartKm(r.startKm());
        if (r.endKm() != null) m.setEndKm(r.endKm());
        if (r.vehicleNo() != null) m.setVehicleNo(r.vehicleNo());
        if (r.remarks() != null) m.setRemarks(r.remarks());

        if (m.getStartKm() != null && m.getEndKm() != null && m.getEndKm() < m.getStartKm())
            throw new IllegalArgumentException("End Km cannot be lower than start Km");

        return mileageRepo.save(m);
    }

    /* ==================== IT DEPARTMENT -> LOGISTICS ==================== */

    /**
     * An IT officer asks logistics to move a product (typically out for
     * warranty). Lands unassigned so an admin can hand it to an officer, and
     * shows under the officer's "IT department jobs" tab once assigned.
     */
    @Transactional
    public DeliveryJobDto createItRequest(DeliveryJobRequest r) {
        Employee me = me();
        DeliveryJob j = new DeliveryJob();
        j.setJobNo(nextJobNo());
        j.setSource(DeliveryJobSource.IT_DEPARTMENT);
        j.setRequestedByName(me.getFullName());
        apply(j, r);
        if (j.getCustomerName() == null || j.getCustomerName().isBlank())
            throw new IllegalArgumentException("Customer is required");
        if (r.assignEmployeeId() != null) j.setDeliveryOfficer(employee(r.assignEmployeeId()));
        return dto(jobRepo.save(j));
    }

    /** Requests this IT officer has sent to logistics, newest first. */
    public List<DeliveryJobDto> myItRequests() {
        String meName = me().getFullName();
        return jobRepo.findAllByOrderByCreatedAtDesc().stream()
                .filter(j -> j.getSource() == DeliveryJobSource.IT_DEPARTMENT)
                .filter(j -> meName.equals(j.getRequestedByName()))
                .map(this::dto)
                .toList();
    }

    /* ==================== ADMIN SIDE ==================== */

    /** Every delivery job, optionally filtered by employee or customer name. */
    public List<DeliveryJobDto> allJobs(String q) {
        String needle = q == null ? "" : q.trim().toLowerCase();
        return jobRepo.findAllByOrderByCreatedAtDesc().stream()
                .map(this::dto)
                .filter(d -> needle.isEmpty()
                        || contains(d.customerName(), needle)
                        || contains(d.deliveryOfficerName(), needle)
                        || contains(d.jobNo(), needle)
                        || contains(d.invoice(), needle))
                .toList();
    }

    @Transactional
    public DeliveryJobDto createJob(DeliveryJobRequest r) {
        DeliveryJob j = new DeliveryJob();
        j.setJobNo(nextJobNo());
        j.setRequestedByName(me().getFullName());
        j.setSource(parseSource(r.source(), DeliveryJobSource.ADMIN));
        apply(j, r);
        if (j.getCustomerName() == null || j.getCustomerName().isBlank())
            throw new IllegalArgumentException("Customer is required");
        if (r.assignEmployeeId() != null) j.setDeliveryOfficer(employee(r.assignEmployeeId()));
        return dto(jobRepo.save(j));
    }

    @Transactional
    public DeliveryJobDto updateJob(Long id, DeliveryJobRequest r) {
        DeliveryJob j = get(id);
        apply(j, r);
        if (r.source() != null) j.setSource(parseSource(r.source(), j.getSource()));
        if (r.assignEmployeeId() != null) j.setDeliveryOfficer(employee(r.assignEmployeeId()));
        return dto(jobRepo.save(j));
    }

    /** Hand the job to a delivery officer - it appears in their My Jobs queue. */
    @Transactional
    public DeliveryJobDto assign(Long id, Long employeeId) {
        DeliveryJob j = get(id);
        if (j.isOfficerLocked() && j.getDeliveryOfficer() != null
                && !j.getDeliveryOfficer().getId().equals(employeeId)) {
            throw new IllegalArgumentException(
                    "This job is locked to " + j.getDeliveryOfficer().getFullName()
                            + " — unlock it before reassigning");
        }
        j.setDeliveryOfficer(employee(employeeId));
        if (j.getStatus() == DeliveryJobStatus.REJECTED) j.setStatus(DeliveryJobStatus.PENDING);
        return dto(jobRepo.save(j));
    }

    @Transactional
    public void deleteJob(Long id) { jobRepo.delete(get(id)); }

    /* ==================== HELPERS ==================== */

    public DeliveryJob get(Long id) {
        return jobRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Delivery job not found: " + id));
    }

    /** "HIGH"/"MEDIUM"/"LOW" from the form, defaulting to MEDIUM. */
    private static Priority parseJobPriority(String v) {
        if (v == null || v.isBlank()) return Priority.MEDIUM;
        try { return Priority.valueOf(v.trim().toUpperCase()); }
        catch (IllegalArgumentException e) { return Priority.MEDIUM; }
    }

    private Client client(Long id) {
        return clientRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + id));
    }

    private Employee employee(Long id) {
        return employeeRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Employee not found: " + id));
    }

    private String nextJobNo() {
        return QuotationService.nextNo(jobRepo::existsByJobNo, "DLV", jobRepo.count());
    }

    /** Copies whatever the caller supplied onto the job, leaving the rest alone. */
    private void apply(DeliveryJob j, DeliveryJobRequest r) {
        if (r.customerName() != null)   j.setCustomerName(r.customerName().trim());
        if (r.address() != null)        j.setAddress(r.address());
        if (r.productDetails() != null) j.setProductDetails(r.productDetails());
        if (r.quantity() != null)       j.setQuantity(r.quantity());
        if (r.serials() != null)        j.setSerials(JobCardDto.joinSerials(r.serials()));
        if (r.invoice() != null)        j.setInvoice(r.invoice());
        if (r.deliveryMode() != null)   j.setDeliveryMode(parseMode(r.deliveryMode()));
        if (r.issueDate() != null)      j.setIssueDate(r.issueDate());
        if (r.handoverDate() != null)   j.setHandoverDate(r.handoverDate());
        if (r.draft() != null)          j.setDraft(r.draft());

        /* Fields added for the admin Logistics job form. */
        if (r.priority() != null)              j.setPriority(parseJobPriority(r.priority()));
        if (r.expectedDeliveryDate() != null)  j.setExpectedDeliveryDate(r.expectedDeliveryDate());
        if (r.officerLocked() != null)         j.setOfficerLocked(r.officerLocked());
        if (r.customerId() != null)            j.setClient(client(r.customerId()));

        if (r.delayTraffic() != null)             j.setDelayTraffic(r.delayTraffic());
        if (r.delayVehicleIssue() != null)        j.setDelayVehicleIssue(r.delayVehicleIssue());
        if (r.delayStoresBusy() != null)          j.setDelayStoresBusy(r.delayStoresBusy());
        if (r.delayCustomerStaffOff() != null)    j.setDelayCustomerStaffOff(r.delayCustomerStaffOff());
        if (r.delaySecurityCheck() != null)       j.setDelaySecurityCheck(r.delaySecurityCheck());
        if (r.delaySupplierUnavailable() != null) j.setDelaySupplierUnavailable(r.delaySupplierUnavailable());
        if (r.delayOther() != null)               j.setDelayOther(r.delayOther());
        if (r.delayReason() != null)              j.setDelayReason(r.delayReason());

        if (j.isDelayOther() && (j.getDelayReason() == null || j.getDelayReason().isBlank()))
            throw new IllegalArgumentException("Write down the reason when \"Other\" is ticked");

        if (r.status() != null) {
            DeliveryJobStatus status = parseStatus(r.status());
            j.setStatus(status);
            if (status == DeliveryJobStatus.COMPLETED) {
                j.setDraft(false);
                if (j.getCompletedAt() == null) j.setCompletedAt(LocalDateTime.now());
            } else {
                j.setCompletedAt(null);
            }
        }
    }

    private static boolean contains(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    private static DeliveryMode parseMode(String v) {
        try {
            return DeliveryMode.valueOf(v.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid delivery mode: " + v);
        }
    }

    private static DeliveryJobStatus parseStatus(String v) {
        try {
            return DeliveryJobStatus.valueOf(v.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid job status: " + v);
        }
    }

    private static DeliveryJobSource parseSource(String v, DeliveryJobSource fallback) {
        if (v == null || v.isBlank()) return fallback;
        try {
            return DeliveryJobSource.valueOf(v.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid job source: " + v);
        }
    }
}
