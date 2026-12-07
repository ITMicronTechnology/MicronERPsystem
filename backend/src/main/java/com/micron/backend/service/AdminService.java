package com.micron.backend.service;

import com.micron.backend.dto.*;
import com.micron.backend.entity.*;
import com.micron.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final SupportJobRepository jobRepo;
<<<<<<< HEAD
    private final ProcurementJobRepository procurementJobRepo;
    private final InventoryService inventoryService;
    private final MessageService messages;
    private final DeliveryJobRepository deliveryJobRepo;

    @org.springframework.beans.factory.annotation.Value("${app.job.late-warn-hours:1}")
    private int lateWarnHours;
    @org.springframework.beans.factory.annotation.Value("${app.job.late-danger-hours:4}")
    private int lateDangerHours;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    private final ClientRepository clientRepo;
    private final RoleRepository roleRepo;
    private final DepartmentRepository departmentRepo;
    private final EmployeeRepository employeeRepo;
    private final SupplierRepository supplierRepo;
    private final ItemRepository itemRepo;
    private final UserRepository userRepo;
    private final TechnicalResponseRepository responseRepo;
    private final CollectionItemRepository collectionRepo;
    private final PasswordEncoder encoder;

    /* ==================== Dashboard ==================== */

<<<<<<< HEAD
    /**
     * @param period WEEK, MONTH (default), YEAR or ALL. It scopes the
     *               per-employee figures only: completions by when they were
     *               closed, open jobs by when they were raised, so both sides
     *               of an officer's clear rate describe the same window. The
     *               job totals across the top are the live queue and are
     *               deliberately NOT windowed -- "23 pending" means 23 jobs
     *               are open right now, whatever period is selected.
     */
    public AdminDashboardResponse dashboard(String period) {
        String window = ReportPeriod.normalise(period == null ? "MONTH" : period);
        LocalDateTime from = ReportPeriod.startOf(window);

        /* Procurement jobs: counted per officer with the same window rules as IT
           (completions by when they closed, open work by when it was raised). */
        List<ProcurementJob> prJobs = procurementJobRepo.findAllByOrderByCreatedAtDesc();
        java.util.Map<Long, long[]> prByEmployee = new java.util.HashMap<>();
        for (ProcurementJob pj : prJobs) {
            if (pj.getAssignedTo() == null) continue;
            long[] slot = prByEmployee.computeIfAbsent(pj.getAssignedTo().getId(), k -> new long[2]);
            if (pj.getStatus() == ProcurementJobStatus.COMPLETED) {
                if (from == null || (pj.getCompletedAt() != null && pj.getCompletedAt().isAfter(from))) slot[0]++;
            } else if (pj.getStatus() != ProcurementJobStatus.REJECTED) {
                if (from == null || (pj.getCreatedAt() != null && pj.getCreatedAt().isAfter(from))) slot[1]++;
            }
        }

        /* Delivery jobs: the same rules, per delivery officer. */
        List<DeliveryJob> dlJobs = deliveryJobRepo.findAllByOrderByCreatedAtDesc();
        java.util.Map<Long, long[]> dlByEmployee = new java.util.HashMap<>();
        for (DeliveryJob dj : dlJobs) {
            if (dj.getDeliveryOfficer() == null) continue;
            long[] slot = dlByEmployee.computeIfAbsent(dj.getDeliveryOfficer().getId(), k -> new long[2]);
            if (dj.getStatus() == DeliveryJobStatus.COMPLETED) {
                if (from == null || (dj.getCompletedAt() != null && dj.getCompletedAt().isAfter(from))) slot[0]++;
            } else if (dj.getStatus() != DeliveryJobStatus.REJECTED) {
                if (from == null || (dj.getCreatedAt() != null && dj.getCreatedAt().isAfter(from))) slot[1]++;
            }
        }

        List<AdminDashboardResponse.EmployeeStat> stats = employeeRepo.findAll().stream()
                .map(e -> new AdminDashboardResponse.EmployeeStat(
                        e.getId(), e.getFullName(), e.getDesignation(),
                        e.getDepartment() == null ? null : e.getDepartment().getDepartmentName(),
                        AuthService.toDataUrl(e.getImage()),
                        from == null
                                ? jobRepo.countByAssignedToIdAndStatus(e.getId(), JobStatus.COMPLETED)
                                : jobRepo.countByAssignedToIdAndStatusAndCompletedAtAfter(e.getId(), JobStatus.COMPLETED, from),
                        from == null
                                ? jobRepo.countByAssignedToIdAndStatusNot(e.getId(), JobStatus.COMPLETED)
                                : jobRepo.countByAssignedToIdAndStatusNotAndCreatedAtAfter(e.getId(), JobStatus.COMPLETED, from),
                        prByEmployee.getOrDefault(e.getId(), new long[2])[0],
                        prByEmployee.getOrDefault(e.getId(), new long[2])[1],
                        dlByEmployee.getOrDefault(e.getId(), new long[2])[0],
                        dlByEmployee.getOrDefault(e.getId(), new long[2])[1]))
                .toList();
        List<JobCardDto> recent = jobRepo.findAllByOrderByCreatedAtDesc().stream()
                .limit(8).map(JobCardDto::of).toList();

        // Closed jobs, most recently finished first. A completed job with no
        // completedAt (legacy data) falls back to when it was raised so it
        // still appears rather than vanishing.
        List<JobCardDto> recentDone = jobRepo.findAllByOrderByCreatedAtDesc().stream()
                .filter(j -> j.getStatus() == JobStatus.COMPLETED)
                .sorted(java.util.Comparator.comparing(
                        (SupportJob j) -> j.getCompletedAt() != null ? j.getCompletedAt() : j.getCreatedAt(),
                        java.util.Comparator.nullsLast(java.util.Comparator.naturalOrder())).reversed())
                .limit(8).map(JobCardDto::of).toList();
=======
    public AdminDashboardResponse dashboard() {
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        List<AdminDashboardResponse.EmployeeStat> stats = employeeRepo.findAll().stream()
                .map(e -> new AdminDashboardResponse.EmployeeStat(
                        e.getId(), e.getFullName(), e.getDesignation(),
                        jobRepo.countByAssignedToIdAndStatusAndCompletedAtAfter(e.getId(), JobStatus.COMPLETED, monthStart),
                        jobRepo.countByAssignedToIdAndStatusNot(e.getId(), JobStatus.COMPLETED)))
                .toList();
        List<JobCardDto> recent = jobRepo.findAllByOrderByCreatedAtDesc().stream()
                .limit(8).map(JobCardDto::of).toList();
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        return new AdminDashboardResponse(
                jobRepo.count(),
                jobRepo.countByStatus(JobStatus.PENDING),
                jobRepo.countByStatus(JobStatus.IN_PROGRESS),
                jobRepo.countByStatus(JobStatus.COMPLETED),
                employeeRepo.count(), clientRepo.count(), itemRepo.count(),
<<<<<<< HEAD
                stats, recent, recentDone, monthlyGraph(), window,
                procurementSummary(prJobs),
                prJobs.stream().limit(8).map(ProcurementJobDto::of).toList(),
                logisticsSummary(dlJobs),
                dlJobs.stream().limit(8).map(j -> DeliveryJobDto.of(j, lateWarnHours, lateDangerHours)).toList());
    }

    private static AdminDashboardResponse.DeptSummary logisticsSummary(List<DeliveryJob> jobs) {
        long pending = 0, inProgress = 0, completed = 0, rejected = 0, overdue = 0, unassigned = 0, drafts = 0;
        LocalDate today = LocalDate.now();
        for (DeliveryJob j : jobs) {
            boolean open = j.getStatus() == DeliveryJobStatus.PENDING || j.getStatus() == DeliveryJobStatus.IN_PROGRESS;
            switch (j.getStatus()) {
                case PENDING -> pending++;
                case IN_PROGRESS -> inProgress++;
                case COMPLETED -> completed++;
                case REJECTED -> rejected++;
            }
            if (open && j.getExpectedDeliveryDate() != null && j.getExpectedDeliveryDate().isBefore(today)) overdue++;
            if (open && j.getDeliveryOfficer() == null) unassigned++;
            if (open && j.isDraft()) drafts++;
        }
        return new AdminDashboardResponse.DeptSummary(
                jobs.size(), pending, inProgress, completed, rejected, overdue, unassigned, drafts);
    }

    private static AdminDashboardResponse.DeptSummary procurementSummary(List<ProcurementJob> jobs) {
        long pending = 0, inProgress = 0, completed = 0, rejected = 0, overdue = 0, unassigned = 0, drafts = 0;
        LocalDate today = LocalDate.now();
        for (ProcurementJob j : jobs) {
            boolean open = j.getStatus() == ProcurementJobStatus.PENDING || j.getStatus() == ProcurementJobStatus.IN_PROGRESS;
            switch (j.getStatus()) {
                case PENDING -> pending++;
                case IN_PROGRESS -> inProgress++;
                case COMPLETED -> completed++;
                case REJECTED -> rejected++;
            }
            if (open && j.getDueDate() != null && j.getDueDate().isBefore(today)) overdue++;
            if (open && j.getAssignedTo() == null) unassigned++;
            if (open && j.isDraft()) drafts++;
        }
        return new AdminDashboardResponse.DeptSummary(
                jobs.size(), pending, inProgress, completed, rejected, overdue, unassigned, drafts);
    }

    /**
     * Last six calendar months of jobs raised against jobs closed.
     *
     * A job is counted in the month it was RAISED for the first series and the
     * month it was CLOSED for the second, so the two lines answer different
     * questions -- how much came in, and how much went out -- rather than
     * double-counting the same job.
     */
    private List<AdminDashboardResponse.MonthPoint> monthlyGraph() {
        java.time.format.DateTimeFormatter label =
                java.time.format.DateTimeFormatter.ofPattern("MMM");
        LocalDate firstOfThisMonth = LocalDate.now().withDayOfMonth(1);

        java.util.Map<LocalDate, long[]> byMonth = new java.util.LinkedHashMap<>();
        for (int i = 5; i >= 0; i--) byMonth.put(firstOfThisMonth.minusMonths(i), new long[2]);

        for (SupportJob j : jobRepo.findAll()) {
            if (j.getCreatedAt() != null) {
                long[] slot = byMonth.get(j.getCreatedAt().toLocalDate().withDayOfMonth(1));
                if (slot != null) slot[0]++;
            }
            if (j.getStatus() == JobStatus.COMPLETED && j.getCompletedAt() != null) {
                long[] slot = byMonth.get(j.getCompletedAt().toLocalDate().withDayOfMonth(1));
                if (slot != null) slot[1]++;
            }
        }

        List<AdminDashboardResponse.MonthPoint> out = new java.util.ArrayList<>();
        byMonth.forEach((m, v) ->
                out.add(new AdminDashboardResponse.MonthPoint(m.format(label), v[0], v[1])));
        return out;
=======
                stats, recent);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    }

    /* ==================== Jobs ==================== */

    public List<JobCardDto> allJobs() {
        return jobRepo.findAllByOrderByCreatedAtDesc().stream().map(JobCardDto::of).toList();
    }

    @Transactional
    public JobCardDto createJob(CreateJobRequest req) {
        SupportJob job = SupportJob.builder()
                .jobNo(nextJobNo())
                .client(resolveCustomer(req))
                .contactPerson(req.contactPerson())
<<<<<<< HEAD
                .contactNo(req.contactNo())
                .priority(parsePriority(req.priority()))
                .reportedIssue(req.reportedIssue())
                .productType(req.productType())
                .productName(req.productName())
                .serial(firstSerial(req))
                .quantity(normalQty(req.quantity()))
                .serials(JobCardDto.joinSerials(req.serials()))
                .invoice(req.invoice())
                .supportType(req.supportType())
                .emergency(Boolean.TRUE.equals(req.emergency()))
=======
                .reportedIssue(req.reportedIssue())
                .productType(req.productType())
                .productName(req.productName())
                .serial(req.serial())
                .invoice(req.invoice())
                .supportType(req.supportType())
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                .build();
        applyAssignment(job, req.assignEmployeeId());
        return JobCardDto.of(jobRepo.save(job));
    }

    @Transactional
    public JobCardDto updateJob(Long id, CreateJobRequest req) {
        SupportJob job = findJob(id);
        job.setClient(resolveCustomer(req));
        job.setContactPerson(req.contactPerson());
<<<<<<< HEAD
        if (req.contactNo() != null) job.setContactNo(req.contactNo());
        if (req.priority() != null) job.setPriority(parsePriority(req.priority()));
        job.setReportedIssue(req.reportedIssue());
        job.setProductType(req.productType());
        job.setProductName(req.productName());
        job.setSerial(firstSerial(req));
        if (req.quantity() != null) job.setQuantity(normalQty(req.quantity()));
        if (req.serials() != null) job.setSerials(JobCardDto.joinSerials(req.serials()));
        job.setInvoice(req.invoice());
        job.setSupportType(req.supportType());
        if (req.emergency() != null) job.setEmergency(req.emergency());
=======
        job.setReportedIssue(req.reportedIssue());
        job.setProductType(req.productType());
        job.setProductName(req.productName());
        job.setSerial(req.serial());
        job.setInvoice(req.invoice());
        job.setSupportType(req.supportType());
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        applyAssignment(job, req.assignEmployeeId());
        return JobCardDto.of(jobRepo.save(job));
    }

<<<<<<< HEAD
    /** At least one unit; a missing or silly quantity is one. */
    private static int normalQty(Integer q) { return q == null || q < 1 ? 1 : q; }

    /**
     * The single `serial` column still drives the job lists, search and the
     * exports, so it mirrors the first serial of the list. When the caller
     * sends no list it keeps whatever single serial was typed.
     */
    private static String firstSerial(CreateJobRequest req) {
        java.util.List<String> list = JobCardDto.splitSerials(JobCardDto.joinSerials(req.serials()));
        return list.isEmpty() ? req.serial() : list.get(0);
    }

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Transactional
    public JobCardDto assignJob(Long jobId, Long employeeId) {
        SupportJob job = findJob(jobId);
        applyAssignment(job, employeeId);
        return JobCardDto.of(jobRepo.save(job));
    }

    @Transactional
    public void deleteJob(Long id) {
        SupportJob job = findJob(id);
        responseRepo.findByJobId(id).ifPresent(resp -> {
            collectionRepo.deleteAll(collectionRepo.findByResponseId(resp.getId()));
            responseRepo.delete(resp);
        });
        jobRepo.delete(job);
    }

    private void applyAssignment(SupportJob job, Long employeeId) {
        if (employeeId == null) return;
        Employee emp = employeeRepo.findById(employeeId)
                .orElseThrow(() -> new IllegalArgumentException("Employee not found: " + employeeId));
<<<<<<< HEAD
        Long before = job.getAssignedTo() != null ? job.getAssignedTo().getId() : null;
        job.setAssignedTo(emp);
        if (job.getAcceptedAt() == null) job.setAcceptedAt(LocalDateTime.now());
        // The job number is set before this runs on create, so the message can name it.
        messages.jobAssignedIfChanged(before, emp, "IT", job.getJobNo(),
                job.getClient() != null ? job.getClient().getCustomerName() : "IT job",
                MessageService.lines(
                        "Customer", job.getClient() != null ? job.getClient().getCustomerName() : null,
                        "Contact", job.getContactPerson(),
                        "Contact no", job.getContactNo(),
                        "Priority", job.getPriority(),
                        "Support type", job.getSupportType(),
                        "Product", job.getProductName(),
                        "Serial", job.getSerial(),
                        "Reported issue", job.getReportedIssue()));
=======
        job.setAssignedTo(emp);
        if (job.getAcceptedAt() == null) job.setAcceptedAt(LocalDateTime.now());
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    }

    private Client resolveCustomer(CreateJobRequest req) {
        if (req.customerId() != null) {
            return clientRepo.findById(req.customerId())
                    .orElseThrow(() -> new IllegalArgumentException("Client not found: " + req.customerId()));
        }
        if (req.customerName() == null || req.customerName().isBlank()
                || req.contactNo() == null || req.contactNo().isBlank()) {
            throw new IllegalArgumentException("Select a customer or provide customer name + contact no");
        }
        return clientRepo.save(Client.builder()
                .customerName(req.customerName()).company(req.company())
                .contactNo(req.contactNo()).email(req.email()).build());
    }

    private String nextJobNo() {
        long n = jobRepo.count() + 1;
        String jobNo;
        do { jobNo = String.format("JOB-%04d", n++); } while (jobRepo.existsByJobNo(jobNo));
        return jobNo;
    }

    private SupportJob findJob(Long id) {
        return jobRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Job not found: " + id));
    }

    /* ==================== Employees ==================== */

    public List<Employee> allEmployees() {
        return employeeRepo.findAll(Sort.by("firstName"));
    }

    @Transactional
    public Employee createEmployee(EmployeeRequest r) {
        Employee emp = employeeRepo.save(applyEmployee(new Employee(), r));
        upsertLogin(emp, r, true);
        return emp;
    }

    @Transactional
    public Employee updateEmployee(Long id, EmployeeRequest r) {
        Employee emp = employeeRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Employee not found: " + id));
        emp = employeeRepo.save(applyEmployee(emp, r));
        upsertLogin(emp, r, false);
        return emp;
    }

    @Transactional
    public void deleteEmployee(Long id) {
        Employee emp = employeeRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Employee not found: " + id));
        jobRepo.findByAssignedToIdOrderByCreatedAtDesc(id)
                .forEach(j -> { j.setAssignedTo(null); jobRepo.save(j); });
<<<<<<< HEAD
        messages.forgetEmployee(id);
        procurementJobRepo.findByAssignedToIdOrderByCreatedAtDesc(id)
                .forEach(j -> { j.setAssignedTo(null); procurementJobRepo.save(j); });
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        userRepo.findByEmployeeId(id).ifPresent(userRepo::delete);
        try {
            employeeRepo.delete(emp);
            employeeRepo.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException(
                    "Employee has work history (logs / responses). Mark them Inactive instead of deleting.");
        }
    }

    private Employee applyEmployee(Employee e, EmployeeRequest r) {
        e.setFirstName(r.firstName()); e.setLastName(r.lastName());
        e.setNic(r.nic()); e.setPhone(r.phone()); e.setMobile(r.mobile());
        e.setEmail(r.email()); e.setImage(r.image()); e.setDesignation(r.designation());
        e.setJoinedDate(r.joinedDate());
        e.setStatus(r.status() == null || r.status().isBlank() ? "Active" : r.status());
        if (r.departmentId() != null) {
            e.setDepartment(departmentRepo.findById(r.departmentId())
                    .orElseThrow(() -> new IllegalArgumentException("Department not found: " + r.departmentId())));
        }
        return e;
    }

    private void upsertLogin(Employee emp, EmployeeRequest r, boolean creating) {
        if (r.username() == null || r.username().isBlank()) return;
        Role role = null;
        if (r.role() != null && !r.role().isBlank()) {
            role = roleRepo.findByRoleNameIgnoreCase(r.role().trim())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Role not found: " + r.role() + " (create it in Roles first)"));
        }
        User existing = userRepo.findByEmployeeId(emp.getId()).orElse(null);
        if (existing == null) {
            if (userRepo.existsByUsername(r.username()))
                throw new IllegalArgumentException("Username already taken: " + r.username());
            if (r.password() == null || r.password().isBlank())
                throw new IllegalArgumentException("Password is required when creating a login");
            userRepo.save(User.builder()
                    .username(r.username().trim())
                    .password(encoder.encode(r.password()))
                    .role(role).employee(emp).build());
        } else {
            if (!existing.getUsername().equals(r.username().trim())
                    && userRepo.existsByUsername(r.username().trim()))
                throw new IllegalArgumentException("Username already taken: " + r.username());
            existing.setUsername(r.username().trim());
            if (role != null) existing.setRole(role);
            if (r.password() != null && !r.password().isBlank())
                existing.setPassword(encoder.encode(r.password()));
            userRepo.save(existing);
        }
    }

    /* ==================== Customers ==================== */

    public List<Client> allCustomers() { return clientRepo.findAll(Sort.by("customerName")); }

    public Client createCustomer(Client c) { c.setId(null); return clientRepo.save(c); }

    public Client updateCustomer(Long id, Client c) {
        Client cur = clientRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Client not found: " + id));
        cur.setCustomerName(c.getCustomerName()); cur.setCompany(c.getCompany());
        cur.setContactNo(c.getContactNo()); cur.setEmail(c.getEmail());
        return clientRepo.save(cur);
    }

    public void deleteCustomer(Long id) {
        try {
            clientRepo.deleteById(id);
            clientRepo.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException("Client has jobs linked - delete those jobs first.");
        }
    }

    /* ==================== Suppliers ==================== */

    public List<Supplier> allSuppliers() { return supplierRepo.findAll(Sort.by("supplierName")); }

    public Supplier createSupplier(Supplier s) { s.setId(null); return supplierRepo.save(s); }

    public Supplier updateSupplier(Long id, Supplier s) {
        Supplier cur = supplierRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Supplier not found: " + id));
        cur.setSupplierName(s.getSupplierName()); cur.setContactPerson(s.getContactPerson());
        cur.setPhone(s.getPhone()); cur.setMobile(s.getMobile()); cur.setEmail(s.getEmail());
<<<<<<< HEAD
        cur.setAddress(s.getAddress());
        cur.setVatNo(s.getVatNo());
        cur.setBrNo(s.getBrNo());
        cur.setStoreAddress(s.getStoreAddress());
        cur.setOfficeAddress(s.getOfficeAddress());
        if (s.getStatus() != null) cur.setStatus(s.getStatus());
        // Warranty was removed from the supplier form — the column is left as it is.
=======
        cur.setAddress(s.getAddress()); cur.setWarrantyMonths(s.getWarrantyMonths());
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        return supplierRepo.save(cur);
    }

    public void deleteSupplier(Long id) {
        try {
            supplierRepo.deleteById(id);
            supplierRepo.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException("Supplier has items linked - remove the link first.");
        }
    }

    /* ==================== Items ==================== */

    public Item updateItem(Long id, AddItemRequest r) {
        Item item = itemRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Item not found: " + id));
        item.setCategory(r.category()); item.setBrand(r.brand()); item.setName(r.name());
        item.setWarrantyYears(r.warrantyYears()); item.setWarrantyMonths(r.warrantyMonths());
        item.setSerial(r.serial()); item.setEmi(r.emi());
        if (!item.isInvoiceLocked()) item.setInvoice(r.invoice());   // invoice lock respected
        item.setModelNo(r.modelNo()); item.setDescription(r.description());
        item.setProductType(r.productType());
        item.setQuantity(r.quantity() == null ? item.getQuantity() : r.quantity());
        item.setSourceType(r.sourceType()); item.setSourceName(r.sourceName());
        if (Boolean.TRUE.equals(r.lockInvoice())) item.setInvoiceLocked(true);
        return itemRepo.save(item);
    }

<<<<<<< HEAD
    /** Same rules as the inventory module: Inactive items delete with their stock records. */
    public void deleteItem(Long id) { inventoryService.deleteItem(id); }

    /** "HIGH"/"MEDIUM"/"LOW" from the form, defaulting to MEDIUM. */
    private static Priority parsePriority(String v) {
        if (v == null || v.isBlank()) return Priority.MEDIUM;
        try { return Priority.valueOf(v.trim().toUpperCase()); }
        catch (IllegalArgumentException e) { return Priority.MEDIUM; }
    }
=======
    public void deleteItem(Long id) { itemRepo.deleteById(id); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}