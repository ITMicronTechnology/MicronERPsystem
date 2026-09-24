package com.micron.backend.controller;

import com.micron.backend.dto.DeliveryJobDto;
import com.micron.backend.dto.DeliveryJobRequest;
import com.micron.backend.service.LogisticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Logistics-department jobs from the admin side. Under /api/admin so
 * SecurityConfig limits it to SYSTEM_ADMIN and ADMIN. Assigning a job here is
 * what makes it appear in the officer's "My Jobs" queue.
 */
@RestController
@RequestMapping("/api/admin/delivery-jobs")
@RequiredArgsConstructor
public class AdminDeliveryJobController {

    private final LogisticsService service;

    /** All delivery jobs; q searches customer, officer, job no or invoice. */
    @GetMapping
    public List<DeliveryJobDto> allJobs(@RequestParam(required = false) String q) { return service.allJobs(q); }

    @PostMapping
    public DeliveryJobDto createJob(@RequestBody DeliveryJobRequest r) { return service.createJob(r); }

    @PutMapping("/{id}")
    public DeliveryJobDto updateJob(@PathVariable Long id, @RequestBody DeliveryJobRequest r) {
        return service.updateJob(id, r);
    }

    @PutMapping("/{id}/assign/{employeeId}")
    public DeliveryJobDto assign(@PathVariable Long id, @PathVariable Long employeeId) {
        return service.assign(id, employeeId);
    }

    @DeleteMapping("/{id}")
    public void deleteJob(@PathVariable Long id) { service.deleteJob(id); }
}
