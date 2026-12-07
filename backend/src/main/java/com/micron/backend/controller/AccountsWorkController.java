package com.micron.backend.controller;

import com.micron.backend.dto.AccountsJobDto;
import com.micron.backend.dto.AccountsJobRequest;
import com.micron.backend.dto.DeliveryJobDto;
import com.micron.backend.dto.DeliveryJobRequest;
import com.micron.backend.service.AccountsJobService;
import com.micron.backend.service.LogisticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * The accounts officer's own work. /api/accounts/** is ACCOUNTS (+ admins).
 *  - jobs an admin gave them (My Jobs)
 *  - delivery jobs they give to logistics officers
 */
@RestController
@RequestMapping("/api/accounts")
@RequiredArgsConstructor
public class AccountsWorkController {

    private final AccountsJobService jobs;
    private final LogisticsService logistics;

    /* ---- My Jobs ---- */
    @GetMapping("/jobs")
    public List<AccountsJobDto> myJobs() { return jobs.myJobs(); }

    @PutMapping("/jobs/{id}")
    public AccountsJobDto update(@PathVariable Long id, @RequestBody AccountsJobRequest r) { return jobs.updateMyJob(id, r); }

    @PutMapping("/jobs/{id}/reject")
    public AccountsJobDto reject(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return jobs.reject(id, body.get("reason"));
    }

    /* ---- delivery jobs given to logistics ---- */
    @GetMapping("/delivery-requests")
    public List<DeliveryJobDto> myDeliveryRequests() { return logistics.myAccountsRequests(); }

    @PostMapping("/delivery-requests")
    public DeliveryJobDto createDeliveryRequest(@RequestBody DeliveryJobRequest r) { return logistics.createAccountsRequest(r); }

    @GetMapping("/logistics-officers")
    public List<Map<String, Object>> logisticsOfficers() { return logistics.logisticsOfficers(); }
}
