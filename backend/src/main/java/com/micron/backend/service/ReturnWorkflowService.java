package com.micron.backend.service;

import com.micron.backend.dto.RepairWorkRequest;
import com.micron.backend.dto.ReturnBulkRequest;
import com.micron.backend.dto.ReturnSummaryResponse;
import com.micron.backend.entity.*;
import com.micron.backend.repository.ClientRepository;
import com.micron.backend.repository.EmployeeRepository;
import com.micron.backend.repository.ProductReturnRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/**
 * The Return sections for IT, IT Admin and Logistics.
 *
 * One register (`product_return`) serves all three; each portal filters it.
 * The workflow is deliberately small, exactly as specified:
 *
 *   add return  ->  REPAIR_PENDING
 *   start       ->  IN_PROGRESS      (findings can be saved as a draft)
 *   complete    ->  COMPLETED
 *
 * Adding a return with a list of serials creates ONE ROW PER SERIAL, so each
 * unit of the same model is repaired and completed on its own.
 *
 * Logistics is read + add only. That is enforced here, not just hidden in the
 * UI, so the rule holds however the endpoint is called.
 */
@Service
@RequiredArgsConstructor
public class ReturnWorkflowService {

    private final ProductReturnRepository repo;
    private final ClientRepository clientRepo;
    private final EmployeeRepository employeeRepo;
    private final AuthService authService;

    /* ==================== reading ==================== */

    /**
     * @param stage  REPAIR_PENDING | IN_PROGRESS | COMPLETED, or null for all
     * @param source IT | IT_ADMIN | LOGISTICS | CUSTOMER, or null for all
     * @param q      free text over return no, product, serial, brand, model,
     *               customer, batch and the assigned technician
     */
    public List<ProductReturn> list(String stage, String source, String q) {
        List<ProductReturn> rows = repo.findAllByOrderByCreatedAtDesc();

        RepairStage st = parseStage(stage);
        if (st != null) rows = rows.stream().filter(r -> st == r.getRepairStage()).toList();

        ReturnSource src = parseSource(source, null);
        if (src != null) rows = rows.stream().filter(r -> src == r.getSource()).toList();

        String needle = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        if (!needle.isEmpty()) {
            rows = rows.stream().filter(r -> match(r, needle)).toList();
        }
        return rows;
    }

    private boolean match(ProductReturn r, String needle) {
        return List.of(
                nz(r.getReturnNo()), nz(r.getProductName()), nz(r.getSerial()),
                nz(r.getBrand()), nz(r.getModel()), nz(r.getItemCode()),
                nz(r.getCustomerName()), nz(r.getBatchNo()), nz(r.getAssignedToName()),
                nz(r.getReturnReason()), nz(r.getRelatedJobNo())
        ).stream().anyMatch(v -> v.toLowerCase(Locale.ROOT).contains(needle));
    }

    public ProductReturn get(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Return not found: " + id));
    }

    public ReturnSummaryResponse summary() {
        List<ProductReturn> all = repo.findAll();
        return new ReturnSummaryResponse(
                all.stream().filter(r -> r.getRepairStage() == RepairStage.REPAIR_PENDING).count(),
                all.stream().filter(r -> r.getRepairStage() == RepairStage.IN_PROGRESS).count(),
                all.stream().filter(r -> r.getRepairStage() == RepairStage.COMPLETED).count(),
                all.stream().filter(r -> r.getAssignedTo() == null
                        && r.getRepairStage() != RepairStage.COMPLETED).count(),
                all.size());
    }

    /** IT technicians the IT Admin can assign work to. */
    public List<Employee> itTechnicians() {
        return employeeRepo.findAll().stream()
                .filter(e -> e.getDepartment() != null
                        && "IT".equalsIgnoreCase(e.getDepartment().getDepartmentName()))
                .sorted(Comparator.comparing(Employee::getFullName))
                .toList();
    }

    /* ==================== adding ==================== */

    /**
     * Create the return. One row per serial in the list; a single row carrying
     * `quantity` when no serials were given.
     */
    @Transactional
    public List<ProductReturn> addReturn(ReturnBulkRequest r) {
        if (r.productName() == null || r.productName().isBlank())
            throw new IllegalArgumentException("The product name is required");
        if (r.returnReason() == null || r.returnReason().isBlank())
            throw new IllegalArgumentException("A return reason is required");

        List<String> serials = new ArrayList<>();
        if (r.serials() != null) {
            for (String s : r.serials()) {
                if (s == null || s.isBlank()) continue;
                String t = s.trim();
                if (serials.stream().anyMatch(x -> x.equalsIgnoreCase(t))) continue;  // de-dupe the list
                serials.add(t);
            }
        }

        Client client = null;
        if (r.customerId() != null) {
            client = clientRepo.findById(r.customerId())
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + r.customerId()));
        }

        Employee assignee = null;
        if (r.assignedToId() != null) {
            assignee = employeeRepo.findById(r.assignedToId())
                    .orElseThrow(() -> new IllegalArgumentException("Employee not found: " + r.assignedToId()));
        }

        LocalDate date = parseDate(r.returnDate());
        ProductCondition condition = parseCondition(r.productCondition());
        ReturnSource source = parseSource(r.source(), ReturnSource.IT);
        String batch = nextBatchNo();

        List<ProductReturn> saved = new ArrayList<>();

        if (serials.isEmpty()) {
            int qty = r.quantity() == null || r.quantity() < 1 ? 1 : r.quantity();
            saved.add(repo.save(build(r, client, assignee, date, condition, source, batch, null, qty)));
        } else {
            for (String serial : serials) {
                // Each serial is one unit, so quantity is always 1 on these rows.
                saved.add(repo.save(build(r, client, assignee, date, condition, source, batch, serial, 1)));
            }
        }
        return saved;
    }

    private ProductReturn build(ReturnBulkRequest r, Client client, Employee assignee,
                                LocalDate date, ProductCondition condition, ReturnSource source,
                                String batch, String serial, int qty) {
        return ProductReturn.builder()
                .returnNo(nextReturnNo())
                .client(client)
                .customerText(blankToNull(r.customerText()))
                .productName(r.productName().trim())
                .brand(blankToNull(r.brand()))
                .model(blankToNull(r.model()))
                .itemCode(blankToNull(r.itemCode()))
                .serial(serial)
                .quantity(qty)
                .returnReason(r.returnReason().trim())
                .returnDate(date)
                .productCondition(condition)
                .status(ReturnStatus.RECEIVED)
                .replacementStatus(ReplacementStatus.NOT_REQUIRED)
                .repairStage(RepairStage.REPAIR_PENDING)
                .source(source)
                .assignedTo(assignee)
                .relatedJobNo(blankToNull(r.relatedJobNo()))
                .batchNo(batch)
                .build();
    }

    /** Edit a pending return. Blocked for Logistics and once the repair is closed. */
    @Transactional
    public ProductReturn update(Long id, ReturnBulkRequest r) {
        denyLogistics("edit a return");
        ProductReturn p = get(id);
        if (p.getRepairStage() == RepairStage.COMPLETED)
            throw new IllegalArgumentException("This repair is completed and can no longer be edited");

        if (r.productName() != null && !r.productName().isBlank()) p.setProductName(r.productName().trim());
        if (r.returnReason() != null && !r.returnReason().isBlank()) p.setReturnReason(r.returnReason().trim());
        p.setBrand(blankToNull(r.brand()));
        p.setModel(blankToNull(r.model()));
        p.setItemCode(blankToNull(r.itemCode()));
        if (r.serials() != null && r.serials().size() == 1 && r.serials().get(0) != null
                && !r.serials().get(0).isBlank()) {
            p.setSerial(r.serials().get(0).trim());
        }
        if (r.quantity() != null && r.quantity() >= 1) p.setQuantity(r.quantity());
        if (r.returnDate() != null) p.setReturnDate(parseDate(r.returnDate()));
        if (r.productCondition() != null) p.setProductCondition(parseCondition(r.productCondition()));
        p.setCustomerText(blankToNull(r.customerText()));
        if (r.customerId() != null) {
            p.setClient(clientRepo.findById(r.customerId())
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + r.customerId())));
        }
        p.setRelatedJobNo(blankToNull(r.relatedJobNo()));
        return repo.save(p);
    }

    @Transactional
    public void delete(Long id) {
        denyLogistics("delete a return");
        ProductReturn p = get(id);
        if (p.getRepairStage() != RepairStage.REPAIR_PENDING)
            throw new IllegalArgumentException("Only a return still in Repair Pending can be deleted");
        repo.delete(p);
    }

    /* ==================== the repair workflow ==================== */

    /** "Start repair" — Repair Pending becomes In Progress. */
    @Transactional
    public ProductReturn startRepair(Long id) {
        denyLogistics("start a repair");
        ProductReturn p = get(id);
        if (p.getRepairStage() == RepairStage.COMPLETED)
            throw new IllegalArgumentException("This repair is already completed");
        if (p.getRepairStage() == RepairStage.IN_PROGRESS)
            return p;                                        // pressing it twice is harmless
        p.setRepairStage(RepairStage.IN_PROGRESS);
        p.setStatus(ReturnStatus.INSPECTING);
        p.setRepairStartedAt(LocalDateTime.now());
        if (p.getAssignedTo() == null) p.setAssignedTo(currentEmployeeOrNull());
        return repo.save(p);
    }

    /** "Save as draft" — keeps the unit In Progress with the findings so far. */
    @Transactional
    public ProductReturn saveDraft(Long id, RepairWorkRequest r) {
        denyLogistics("save repair findings");
        ProductReturn p = get(id);
        if (p.getRepairStage() == RepairStage.COMPLETED)
            throw new IllegalArgumentException("This repair is completed — findings can no longer be changed");
        if (p.getRepairStage() == RepairStage.REPAIR_PENDING) {
            p.setRepairStage(RepairStage.IN_PROGRESS);
            p.setStatus(ReturnStatus.INSPECTING);
            p.setRepairStartedAt(LocalDateTime.now());
        }
        applyWork(p, r);
        p.setDraft(true);
        if (p.getAssignedTo() == null) p.setAssignedTo(currentEmployeeOrNull());
        return repo.save(p);
    }

    /** "Complete repair" — closes the unit and moves it to the Completed tab. */
    @Transactional
    public ProductReturn complete(Long id, RepairWorkRequest r) {
        denyLogistics("complete a repair");
        ProductReturn p = get(id);
        if (p.getRepairStage() == RepairStage.COMPLETED)
            throw new IllegalArgumentException("This repair is already completed");
        applyWork(p, r);
        if (p.getDiagnosis() == null || p.getDiagnosis().isBlank())
            throw new IllegalArgumentException("Record what was found before completing the repair");
        p.setRepairStage(RepairStage.COMPLETED);
        p.setStatus(ReturnStatus.COMPLETED);
        p.setDraft(false);
        p.setRepairCompletedAt(LocalDateTime.now());
        p.setCompletedByName(currentDisplayName());
        if (p.getAssignedTo() == null) p.setAssignedTo(currentEmployeeOrNull());
        return repo.save(p);
    }

    /** IT Admin assigns a returned unit to an IT technician. */
    @Transactional
    public ProductReturn assign(Long id, Long employeeId) {
        denyLogistics("assign a return");
        ProductReturn p = get(id);
        if (p.getRepairStage() == RepairStage.COMPLETED)
            throw new IllegalArgumentException("This repair is completed and cannot be reassigned");
        Employee e = employeeRepo.findById(employeeId)
                .orElseThrow(() -> new IllegalArgumentException("Employee not found: " + employeeId));
        p.setAssignedTo(e);
        return repo.save(p);
    }

    private void applyWork(ProductReturn p, RepairWorkRequest r) {
        if (r == null) return;
        if (r.diagnosis() != null) p.setDiagnosis(blankToNull(r.diagnosis()));
        if (r.repairNotes() != null) p.setRepairNotes(blankToNull(r.repairNotes()));
        if (r.partsUsed() != null) p.setPartsUsed(blankToNull(r.partsUsed()));
    }

    /* ==================== helpers ==================== */

    /**
     * Logistics may look at returns and log new ones — nothing else. Enforced
     * server-side so the rule cannot be bypassed by calling the API directly.
     */
    private void denyLogistics(String what) {
        String role = currentRole();
        if (RoleName.LOGISTICS_OFFICER.equals(role))
            throw new AccessDeniedException("Logistics cannot " + what
                    + " — returns are repaired by the IT department");
    }

    private String currentRole() {
        try {
            User u = authService.currentUser();
            return u.getRole() != null ? u.getRole().getRoleName() : null;
        } catch (RuntimeException e) { return null; }
    }

    private Employee currentEmployeeOrNull() {
        try { return authService.currentUser().getEmployee(); }
        catch (RuntimeException e) { return null; }
    }

    private String currentDisplayName() {
        try {
            User u = authService.currentUser();
            return u.getEmployee() != null ? u.getEmployee().getFullName() : u.getUsername();
        } catch (RuntimeException e) { return "system"; }
    }

    private String nextReturnNo() {
        long n = repo.count() + 1;
        String no;
        do { no = String.format("RET-%05d", n++); } while (repo.existsByReturnNo(no));
        return no;
    }

    /** Groups every row created from one serial list, so a batch can be traced. */
    private String nextBatchNo() {
        return "RB-" + LocalDateTime.now().format(
                java.time.format.DateTimeFormatter.ofPattern("yyMMddHHmmss"));
    }

    private static RepairStage parseStage(String v) {
        if (v == null || v.isBlank() || "ALL".equalsIgnoreCase(v.trim())) return null;
        try { return RepairStage.valueOf(v.trim().toUpperCase(Locale.ROOT)); }
        catch (IllegalArgumentException e) { throw new IllegalArgumentException("Unknown repair stage: " + v); }
    }

    private static ReturnSource parseSource(String v, ReturnSource fallback) {
        if (v == null || v.isBlank() || "ALL".equalsIgnoreCase(v.trim())) return fallback;
        try { return ReturnSource.valueOf(v.trim().toUpperCase(Locale.ROOT)); }
        catch (IllegalArgumentException e) { throw new IllegalArgumentException("Unknown return source: " + v); }
    }

    private static ProductCondition parseCondition(String v) {
        if (v == null || v.isBlank()) return ProductCondition.USED;
        try { return ProductCondition.valueOf(v.trim().toUpperCase(Locale.ROOT)); }
        catch (IllegalArgumentException e) { return ProductCondition.USED; }
    }

    private static LocalDate parseDate(String v) {
        if (v == null || v.isBlank()) return LocalDate.now();
        try { return LocalDate.parse(v.trim()); }
        catch (RuntimeException e) { throw new IllegalArgumentException("Invalid date: " + v); }
    }

    private static String blankToNull(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }

    private static String nz(String v) { return v == null ? "" : v; }
}
