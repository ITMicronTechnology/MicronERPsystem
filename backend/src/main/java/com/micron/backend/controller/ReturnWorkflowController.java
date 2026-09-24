package com.micron.backend.controller;

import com.micron.backend.dto.RepairWorkRequest;
import com.micron.backend.dto.ReturnBulkRequest;
import com.micron.backend.dto.ReturnSummaryResponse;
import com.micron.backend.entity.Employee;
import com.micron.backend.entity.ProductReturn;
import com.micron.backend.service.ReturnWorkflowService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * The Return sections. One API, three portals:
 *
 *   IT        (/returns)            add, repair, complete
 *   IT Admin  (/it-admin/returns)   the same, plus assigning units to technicians
 *   Logistics (/logistics/returns)  view and add only
 *
 * The Logistics restriction is enforced in ReturnWorkflowService, so it holds
 * no matter who calls the endpoint.
 */
@RestController
@RequestMapping("/api/returns")
@RequiredArgsConstructor
public class ReturnWorkflowController {

    private final ReturnWorkflowService service;

    /** Stage tab + optional source filter + free-text search. */
    @GetMapping
    public List<ProductReturn> list(@RequestParam(required = false) String stage,
                                    @RequestParam(required = false) String source,
                                    @RequestParam(required = false) String q) {
        return service.list(stage, source, q);
    }

    /** Counters behind the three tabs. */
    @GetMapping("/summary")
    public ReturnSummaryResponse summary() { return service.summary(); }

    /** IT technicians the IT Admin can assign returns to. */
    @GetMapping("/technicians")
    public List<Employee> technicians() { return service.itTechnicians(); }

    @GetMapping("/{id}")
    public ProductReturn get(@PathVariable Long id) { return service.get(id); }

    /** Add a return — one row created per serial in the list. */
    @PostMapping
    public List<ProductReturn> add(@RequestBody ReturnBulkRequest r) { return service.addReturn(r); }

    @PutMapping("/{id}")
    public ProductReturn update(@PathVariable Long id, @RequestBody ReturnBulkRequest r) {
        return service.update(id, r);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) { service.delete(id); }

    /* ---------- repair workflow ---------- */

    @PutMapping("/{id}/start")
    public ProductReturn start(@PathVariable Long id) { return service.startRepair(id); }

    @PutMapping("/{id}/draft")
    public ProductReturn draft(@PathVariable Long id, @RequestBody RepairWorkRequest r) {
        return service.saveDraft(id, r);
    }

    @PutMapping("/{id}/complete")
    public ProductReturn complete(@PathVariable Long id, @RequestBody RepairWorkRequest r) {
        return service.complete(id, r);
    }

    /** IT Admin only in practice — assigns the unit to an IT technician. */
    @PutMapping("/{id}/assign/{employeeId}")
    public ProductReturn assign(@PathVariable Long id, @PathVariable Long employeeId) {
        return service.assign(id, employeeId);
    }
}
