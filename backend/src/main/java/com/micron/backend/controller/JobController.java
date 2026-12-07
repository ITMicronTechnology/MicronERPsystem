package com.micron.backend.controller;

import com.micron.backend.dto.*;
import com.micron.backend.service.JobService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/jobs")
@RequiredArgsConstructor
public class JobController {

    private final JobService jobService;

    /** 02 Job Portal - open job cards with Accept buttons + counters. */
    @GetMapping("/portal")
    public JobPortalResponse portal() {
        return jobService.portal();
    }

<<<<<<< HEAD
    /**
     * Emergency job an officer took directly. Same details as an admin-created
     * job; lands flagged as an emergency and assigned to whoever logged it.
     */
    @PostMapping("/emergency")
    public JobCardDto createEmergency(@RequestBody CreateJobRequest req) {
        return jobService.createEmergency(req);
    }

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    /** Accept button on a job card. */
    @PostMapping("/{id}/accept")
    public JobCardDto accept(@PathVariable Long id) {
        return jobService.accept(id);
    }

    /** 03 My Jobs - the logged-in employee's queue. */
    @GetMapping("/my")
    public List<JobCardDto> myQueue() {
        return jobService.myQueue();
    }

    /** Clicking a job in the queue shows full details + saved response. */
    @GetMapping("/{id}")
    public JobDetailDto detail(@PathVariable Long id) {
        return jobService.detail(id);
    }

    /**
     * Auto-save / Save draft. Call this when the employee fills any area and
     * leaves the tab - the job shows as IN_PROGRESS in the queue.
     */
    @PutMapping("/{id}/response/draft")
    public JobDetailDto saveDraft(@PathVariable Long id,
                                  @RequestBody TechnicalResponseRequest request) {
        return jobService.saveResponse(id, request, true);
    }

    /** Submit response - runs QC pass / collection item / completion logic. */
    @PutMapping("/{id}/response/submit")
    public JobDetailDto submit(@PathVariable Long id,
                               @RequestBody TechnicalResponseRequest request) {
        return jobService.saveResponse(id, request, false);
    }
}
