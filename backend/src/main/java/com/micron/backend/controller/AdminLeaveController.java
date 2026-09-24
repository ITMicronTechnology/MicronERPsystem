package com.micron.backend.controller;

import com.micron.backend.dto.AdminLeavesResponse;
import com.micron.backend.dto.LeaveDecisionRequest;
import com.micron.backend.dto.LeaveBalanceRow;
import com.micron.backend.dto.LeaveDto;
import com.micron.backend.service.LeaveService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

/**
 * Leave approvals. Sits under /api/admin so SecurityConfig's existing rule
 * limits it to SYSTEM_ADMIN and ADMIN - nobody else can approve or reject.
 */
@RestController
@RequestMapping("/api/admin/leaves")
@RequiredArgsConstructor
public class AdminLeaveController {

    private final LeaveService service;

    /** KPI tiles + request list. Both params optional. */
    @GetMapping
    public AdminLeavesResponse leaves(@RequestParam(required = false) String q,
                                      @RequestParam(required = false) String status) {
        return service.adminLeaves(q, status);
    }

    /**
     * Remaining leaves for the year: casual 7, medical 7, maternity 84,
     * parents 3, with short leaves and half days reported separately.
     */
    @GetMapping("/balances")
    public java.util.List<LeaveBalanceRow> balances(@RequestParam(required = false) Integer year,
                                                    @RequestParam(required = false) String q) {
        return service.balances(year, q);
    }

    /** Approve or reject one pending request. */
    @PutMapping("/{id}/decide")
    public LeaveDto decide(@PathVariable Long id, @RequestBody LeaveDecisionRequest r) {
        return service.decide(id, r);
    }
}
