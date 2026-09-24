package com.micron.backend.controller;

import com.micron.backend.dto.DeliveryJobDto;
import com.micron.backend.dto.DeliveryJobRequest;
import com.micron.backend.dto.LogisticsDashboardResponse;
import com.micron.backend.dto.MileageRequest;
import com.micron.backend.entity.DailyMileage;
import com.micron.backend.service.LogisticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Logistics portal - the delivery officer's own screens.
 *
 * Everything here is scoped to the logged-in officer. Creating and assigning
 * jobs on behalf of the department lives in AdminDeliveryJobController; the
 * /it-requests pair is open to IT officers so they can send a product out.
 */
@RestController
@RequestMapping("/api/logistics")
@RequiredArgsConstructor
public class LogisticsController {

    private final LogisticsService service;

    /* ---------- dashboard ---------- */

    @GetMapping("/dashboard")
    public LogisticsDashboardResponse dashboard(
            @RequestParam(required = false, defaultValue = "ALL") String period) {
        return service.dashboard(period);
    }

    /* ---------- my jobs ---------- */

    /** My whole queue including drafts; the page splits it into tabs. */
    @GetMapping("/jobs")
    public List<DeliveryJobDto> myJobs() { return service.myJobs(); }

    /** Emergency job the officer took directly. */
    @PostMapping("/jobs/emergency")
    public DeliveryJobDto createEmergency(@RequestBody DeliveryJobRequest r) { return service.createEmergency(r); }

    /** Progress, delay reasons, handover time, or "save as draft". */
    @PutMapping("/jobs/{id}")
    public DeliveryJobDto updateMyJob(@PathVariable Long id, @RequestBody DeliveryJobRequest r) {
        return service.updateMyJob(id, r);
    }

    /** Reject a job - the reason is mandatory. */
    @PutMapping("/jobs/{id}/reject")
    public DeliveryJobDto reject(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.reject(id, body.get("reason"));
    }

    /* ---------- daily mileage ---------- */

    @GetMapping("/mileage")
    public List<DailyMileage> myMileage() { return service.myMileage(); }

    /** Upserts the row for that day, so start and end can be saved separately. */
    @PostMapping("/mileage")
    public DailyMileage saveMileage(@RequestBody MileageRequest r) { return service.saveMileage(r); }

    /* ---------- IT department -> logistics ---------- */

    @GetMapping("/it-requests")
    public List<DeliveryJobDto> myItRequests() { return service.myItRequests(); }

    @PostMapping("/it-requests")
    public DeliveryJobDto createItRequest(@RequestBody DeliveryJobRequest r) { return service.createItRequest(r); }
}
