package com.micron.backend.controller;

import com.micron.backend.dto.ProcurementJobDto;
import com.micron.backend.dto.ProcurementJobRequest;
import com.micron.backend.service.ProcurementJobService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Procurement-department jobs from the admin side. Under /api/admin so
 * SecurityConfig limits it to SYSTEM_ADMIN and ADMIN. Assigning a job here is
 * what makes it appear in the officer's "My Jobs" on the procurement portal.
 */
@RestController
@RequestMapping("/api/admin/procurement-jobs")
@RequiredArgsConstructor
public class AdminProcurementJobController {

    private final ProcurementJobService service;

    @GetMapping
    public List<ProcurementJobDto> allJobs() { return service.allJobs(); }

    @PostMapping
    public ProcurementJobDto createJob(@RequestBody ProcurementJobRequest r) { return service.createJob(r); }

    @PutMapping("/{id}")
    public ProcurementJobDto updateJob(@PathVariable Long id, @RequestBody ProcurementJobRequest r) {
        return service.updateJob(id, r);
    }

    @PutMapping("/{id}/assign/{employeeId}")
    public ProcurementJobDto assign(@PathVariable Long id, @PathVariable Long employeeId) {
        return service.assign(id, employeeId);
    }

    @DeleteMapping("/{id}")
    public void deleteJob(@PathVariable Long id) { service.deleteJob(id); }
}
