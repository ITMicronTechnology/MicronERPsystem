package com.micron.backend.controller;

import com.micron.backend.dto.QuotationRequest;
import com.micron.backend.entity.Quotation;
import com.micron.backend.service.ProcurementService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Phase 3 — Procurement API. /api/proc/** → PROCUREMENT_OFFICER (+ admins). */
@RestController
@RequestMapping("/api/proc")
@RequiredArgsConstructor
public class ProcurementController {

    private final ProcurementService service;
    private static String user(Authentication a) { return a != null ? a.getName() : "system"; }

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        return Map.of("promiseCount", service.count(), "totalMargin", service.totalMargin());
    }

    /** Customer list for the Promise picker. */
    @GetMapping("/customers")
    public List<com.micron.backend.entity.Client> customers() { return service.customers(); }

    @GetMapping("/promises")
    public List<Quotation> promises() { return service.promises(); }
    @GetMapping("/promises/{id}")
    public Quotation get(@PathVariable Long id) { return service.get(id); }
    @PostMapping("/promises")
    public Quotation create(@RequestBody QuotationRequest r, Authentication a) { return service.create(r, user(a)); }
    @PutMapping("/promises/{id}")
    public Quotation update(@PathVariable Long id, @RequestBody QuotationRequest r) { return service.update(id, r); }
    @DeleteMapping("/promises/{id}")
    public void delete(@PathVariable Long id) { service.delete(id); }
}
