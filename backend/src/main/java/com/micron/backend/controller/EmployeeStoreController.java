package com.micron.backend.controller;

import com.micron.backend.dto.StockRequestRequest;
import com.micron.backend.entity.StockRequest;
import com.micron.backend.service.StoreService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Employee self-service for stock requests. Open to any authenticated user
 * (unlike /api/store/**, which stays restricted to SYSTEM_ADMIN / ADMIN /
 * LOGISTICS_OFFICER). Every method resolves the caller's identity from the
 * Authentication object — never from the request body — and the service
 * layer enforces that a user can only see, edit, or cancel their own
 * requests, and only while still PENDING.
 */
@RestController
@RequestMapping("/api/employee/requests")
@RequiredArgsConstructor
public class EmployeeStoreController {

    private final StoreService service;

    private static String user(Authentication a) {
        if (a == null) throw new IllegalStateException("Not authenticated");
        return a.getName();
    }

    @GetMapping
    public List<StockRequest> myRequests(Authentication a) {
        return service.myRequests(user(a));
    }

    @PostMapping
    public StockRequest create(@RequestBody StockRequestRequest r, Authentication a) {
        return service.createOwnRequest(r, user(a));
    }

    @PutMapping("/{id}")
    public StockRequest update(@PathVariable Long id, @RequestBody StockRequestRequest r, Authentication a) {
        return service.updateOwnRequest(id, r, user(a));
    }

    @PutMapping("/{id}/cancel")
    public StockRequest cancel(@PathVariable Long id, Authentication a) {
        return service.cancelOwnRequest(id, user(a));
    }
}