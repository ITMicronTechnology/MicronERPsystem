package com.micron.backend.service;

import com.micron.backend.dto.*;
import com.micron.backend.entity.*;
import com.micron.backend.repository.CollectionItemRepository;
import com.micron.backend.repository.SupportJobRepository;
import com.micron.backend.repository.TechnicalResponseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class JobService {

    private final SupportJobRepository jobRepo;
    private final TechnicalResponseRepository responseRepo;
    private final CollectionItemRepository collectionRepo;
    private final AuthService authService;
<<<<<<< HEAD
    private final AdminService adminService;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

    /* ---------- Job Portal ---------- */

    /** Open jobs with Accept buttons + total / assigned / pending counters. */
    public JobPortalResponse portal() {
        List<JobCardDto> available = jobRepo
                .findByStatusAndAssignedToIsNullOrderByCreatedAtAsc(JobStatus.PENDING)
                .stream().map(this::toCard).toList();
        return new JobPortalResponse(
                jobRepo.count(),
                jobRepo.countByAssignedToIsNotNull(),
                jobRepo.countByStatus(JobStatus.PENDING),
                available);
    }

<<<<<<< HEAD
    /**
     * Emergency job the IT officer took directly, outside the job portal.
     * Uses the same details an admin-created job carries, is flagged as an
     * emergency, and lands assigned to whoever logged it.
     */
    @Transactional
    public JobCardDto createEmergency(CreateJobRequest req) {
        Employee me = authService.currentEmployee();
        // An emergency job is high priority unless the officer said otherwise.
        String priority = req.priority() == null || req.priority().isBlank() ? "HIGH" : req.priority();
        return adminService.createJob(new CreateJobRequest(
                req.customerId(), req.customerName(), req.company(), req.contactNo(), req.email(),
                req.contactPerson(), req.reportedIssue(), req.productType(), req.productName(),
                req.serial(), req.quantity(), req.serials(),
                req.invoice(), req.supportType(), me.getId(), priority, Boolean.TRUE));
    }

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    /** Employee presses Accept on a job card. */
    @Transactional
    public JobCardDto accept(Long jobId) {
        SupportJob job = find(jobId);
        if (job.getAssignedTo() != null)
            throw new IllegalArgumentException("Job already accepted by another employee");
        job.setAssignedTo(authService.currentEmployee());
        job.setAcceptedAt(LocalDateTime.now());
        return toCard(jobRepo.save(job));
    }

    /* ---------- My Jobs ---------- */

    public List<JobCardDto> myQueue() {
        return jobRepo.findByAssignedToIdOrderByCreatedAtDesc(
                authService.currentEmployee().getId())
                .stream().map(this::toCard).toList();
    }

    public JobDetailDto detail(Long jobId) {
        SupportJob job = find(jobId);
        TechnicalResponse response = responseRepo.findByJobId(jobId).orElse(null);
        return new JobDetailDto(toCard(job), response);
    }

    /**
     * Save the technical response.
     * draft = true  -> auto-save; job moves to IN_PROGRESS (per spec: if the
     *                  employee fills any area and leaves the tab, it saves as
     *                  draft and shows in the queue as in-progress).
     * draft = false -> submit; QC fail creates a collection item, and
     *                  jobCompleted = true closes the job.
     */
    @Transactional
    public JobDetailDto saveResponse(Long jobId, TechnicalResponseRequest req, boolean draft) {
        SupportJob job = find(jobId);
        Employee me = authService.currentEmployee();
        if (job.getAssignedTo() == null || !job.getAssignedTo().getId().equals(me.getId()))
            throw new IllegalArgumentException("This job is not assigned to you");

        TechnicalResponse response = responseRepo.findByJobId(jobId)
                .orElseGet(() -> TechnicalResponse.builder().job(job).build());

        response.setProblemFound(req.problemFound());
        response.setGivenSolution(req.givenSolution());
        response.setUpdatedParts(req.updatedParts());
        response.setSerialNumbers(req.serialNumbers());
        response.setInvoice(req.invoice());
        response.setTesting(req.testing());
        response.setQcPass(req.qcPass());
        response.setJobCompleted(req.jobCompleted());
        response.setDraft(draft);
        response = responseRepo.save(response);

        if (draft) {
            if (job.getStatus() == JobStatus.PENDING) job.setStatus(JobStatus.IN_PROGRESS);
        } else {
            if (Boolean.FALSE.equals(req.qcPass())) {
                collectionRepo.save(CollectionItem.builder()
                        .response(response)
                        .fromLocation(req.fromLocation())
                        .toLocation(req.toLocation())
                        .remarks(req.collectionRemarks())
                        .build());
            }
            if (Boolean.TRUE.equals(req.jobCompleted())) {
                job.setStatus(JobStatus.COMPLETED);
                job.setCompletedAt(LocalDateTime.now());
            } else {
                job.setStatus(JobStatus.IN_PROGRESS);
            }
        }
        jobRepo.save(job);
        return new JobDetailDto(toCard(job), response);
    }

    /* ---------- helpers ---------- */

    private SupportJob find(Long id) {
        return jobRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Job not found: " + id));
    }

    private JobCardDto toCard(SupportJob j) {
        return JobCardDto.of(j);
    }
}
