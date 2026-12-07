package com.micron.backend.controller;

import com.micron.backend.dto.ProcurementJobDto;
import com.micron.backend.dto.ProcurementJobRequest;
import com.micron.backend.service.ProcurementJobService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * "My Jobs" on the procurement portal - the jobs an admin assigned to the
 * signed-in officer. /api/proc/** is PROCUREMENT (+ SALES, admins).
 */
@RestController
@RequestMapping("/api/proc/jobs")
@RequiredArgsConstructor
public class ProcurementJobController {

    private final ProcurementJobService service;

    @GetMapping
    public List<ProcurementJobDto> myJobs() { return service.myJobs(); }

    /** Record work, save as draft ({draft:true}) or move the status on ({status:"COMPLETED"}). */
    @PutMapping("/{id}")
    public ProcurementJobDto update(@PathVariable Long id, @RequestBody ProcurementJobRequest r) {
        return service.updateMyJob(id, r);
    }

    /** { "reason": "..." } - mandatory. */
    @PutMapping("/{id}/reject")
    public ProcurementJobDto reject(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.reject(id, body.get("reason"));
    }
}
