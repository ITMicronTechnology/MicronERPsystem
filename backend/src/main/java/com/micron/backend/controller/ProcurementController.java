package com.micron.backend.controller;

<<<<<<< HEAD
import com.micron.backend.dto.ProcurementDashboardResponse;
import com.micron.backend.dto.QuotationPrintResponse;
import com.micron.backend.dto.QuotationRequest;
import com.micron.backend.dto.QuoteCustomerRequest;
import com.micron.backend.entity.Client;
import com.micron.backend.entity.Quotation;
import com.micron.backend.service.ProcurementService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
=======
import com.micron.backend.dto.QuotationRequest;
import com.micron.backend.entity.Quotation;
import com.micron.backend.service.ProcurementService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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

<<<<<<< HEAD
    /** Landing page: pending quotations, tender/bond headlines and the read-only stock section. */
    @GetMapping("/dashboard")
    public ProcurementDashboardResponse dashboard() { return service.dashboard(); }

    /** Customer list for the Promise picker. */
    @GetMapping("/customers")
    public List<Client> customers() { return service.customers(); }
    /** Quick add from the quotation screen. */
    @PostMapping("/customers")
    public Client createCustomer(@RequestBody QuoteCustomerRequest r) { return service.createCustomer(r); }

    @GetMapping("/promises")
    public List<Quotation> promises(@RequestParam(required = false) String status,
                                    @RequestParam(required = false) String q) {
        return service.promises(status, q);
    }
    /** Preview of the "Our Reference" the next save issues, e.g. MTH/26/09/28-03. */
    @GetMapping("/promises/next-reference")
    public Map<String, String> nextReference(@RequestParam(required = false) String entity,
                                             @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return Map.of("ourReference", service.nextOurReference(entity, date));
    }
    @GetMapping("/promises/{id}")
    public Quotation get(@PathVariable Long id) { return service.get(id); }
    @GetMapping("/quotations/{id}/print")
    public QuotationPrintResponse print(@PathVariable Long id) { return service.print(id); }
=======
    /** Customer list for the Promise picker. */
    @GetMapping("/customers")
    public List<com.micron.backend.entity.Client> customers() { return service.customers(); }

    @GetMapping("/promises")
    public List<Quotation> promises() { return service.promises(); }
    @GetMapping("/promises/{id}")
    public Quotation get(@PathVariable Long id) { return service.get(id); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @PostMapping("/promises")
    public Quotation create(@RequestBody QuotationRequest r, Authentication a) { return service.create(r, user(a)); }
    @PutMapping("/promises/{id}")
    public Quotation update(@PathVariable Long id, @RequestBody QuotationRequest r) { return service.update(id, r); }
<<<<<<< HEAD
    @PutMapping("/promises/{id}/status")
    public Quotation status(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.setStatus(id, body.getOrDefault("status", "DRAFT"));
    }
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @DeleteMapping("/promises/{id}")
    public void delete(@PathVariable Long id) { service.delete(id); }
}
