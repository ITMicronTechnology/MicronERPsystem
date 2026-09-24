package com.micron.backend.controller;

import com.micron.backend.dto.LeaveApplyRequest;
import com.micron.backend.dto.LeaveDto;
import com.micron.backend.dto.MyLeavesResponse;
import com.micron.backend.service.LeaveService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

/**
 * "My Leaves" - shared by every portal (IT, Procurement, Logistics, Store,
 * Admin and System Admin). Any authenticated employee may apply for and
 * withdraw their own leave; approving lives in AdminLeaveController.
 */
@RestController
@RequestMapping("/api/leaves")
@RequiredArgsConstructor
public class LeaveController {

    private final LeaveService service;

    /* ---- my leaves ---- */

    /** Monthly balance, status counters and my full leave history. */
    @GetMapping
    public MyLeavesResponse myLeaves() { return service.myLeaves(); }

    @PostMapping
    public LeaveDto apply(@RequestBody LeaveApplyRequest r) { return service.apply(r); }

    @PutMapping("/{id}/cancel")
    public LeaveDto cancel(@PathVariable Long id) { return service.cancel(id); }
}
