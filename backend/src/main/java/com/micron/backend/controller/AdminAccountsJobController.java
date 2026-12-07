package com.micron.backend.controller;

import com.micron.backend.dto.AccountsJobDto;
import com.micron.backend.dto.AccountsJobRequest;
import com.micron.backend.service.AccountsJobService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Accounts-department jobs from the admin side. Under /api/admin, so
 * SecurityConfig limits it to SYSTEM_ADMIN and ADMIN. Assigning a job puts it
 * in the officer's My Jobs and in their Messages.
 */
@RestController
@RequestMapping("/api/admin/accounts-jobs")
@RequiredArgsConstructor
public class AdminAccountsJobController {

    private final AccountsJobService service;

    @GetMapping
    public List<AccountsJobDto> allJobs() { return service.allJobs(); }

    @PostMapping
    public AccountsJobDto createJob(@RequestBody AccountsJobRequest r) { return service.createJob(r); }

    @PutMapping("/{id}")
    public AccountsJobDto updateJob(@PathVariable Long id, @RequestBody AccountsJobRequest r) {
        return service.updateJob(id, r);
    }

    @PutMapping("/{id}/assign/{employeeId}")
    public AccountsJobDto assign(@PathVariable Long id, @PathVariable Long employeeId) {
        return service.assign(id, employeeId);
    }

    @DeleteMapping("/{id}")
    public void deleteJob(@PathVariable Long id) { service.deleteJob(id); }
}
