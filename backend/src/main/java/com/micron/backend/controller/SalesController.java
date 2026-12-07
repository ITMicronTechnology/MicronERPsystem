package com.micron.backend.controller;

import com.micron.backend.dto.*;
import com.micron.backend.entity.*;
import com.micron.backend.service.SalesService;
import lombok.RequiredArgsConstructor;
<<<<<<< HEAD
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
=======
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import java.util.List;
import java.util.Map;

/** Phase 4 — Sales API. /api/sales/** → SALES_OFFICER (+ admins). */
@RestController
@RequestMapping("/api/sales")
@RequiredArgsConstructor
public class SalesController {

    private final SalesService service;
    private static String user(Authentication a) { return a != null ? a.getName() : "system"; }

    @GetMapping("/summary")
    public CommercialSummaryResponse summary() { return service.summary(); }

    /** Customer list for the quotation / order pickers (sales officers can't hit /api/admin). */
    @GetMapping("/customers")
    public List<Client> customers() { return service.customers(); }
<<<<<<< HEAD
    /** Quick add from the quotation screen. */
    @PostMapping("/customers")
    public Client createCustomer(@RequestBody QuoteCustomerRequest r) { return service.createCustomer(r); }
    /** Key Customers screen: { "customerType": "KEY" | "REGULAR" }. */
    @PutMapping("/customers/{id}/customer-type")
    public Client customerType(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.setCustomerType(id, body.get("customerType"));
    }

    /* ---- quotations (key customer / email & post) ---- */
    @GetMapping("/quotations")
    public List<Quotation> quotations(@RequestParam String channel,
                                      @RequestParam(required = false) String status,
                                      @RequestParam(required = false) String q) {
        return service.byChannel(channel, status, q);
    }
    /** Preview of the "Our Reference" the next save issues, e.g. MTH/26/09/28-03. */
    @GetMapping("/quotations/next-reference")
    public Map<String, String> nextReference(@RequestParam(required = false) String entity,
                                             @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return Map.of("ourReference", service.nextOurReference(entity, date));
    }
    @GetMapping("/quotations/{id}")
    public Quotation quotation(@PathVariable Long id) { return service.getQuotation(id); }
    @GetMapping("/quotations/{id}/print")
    public QuotationPrintResponse printQuotation(@PathVariable Long id) { return service.printQuotation(id); }
=======

    /* ---- quotations (key customer / email & post) ---- */
    @GetMapping("/quotations")
    public List<Quotation> quotations(@RequestParam String channel) { return service.byChannel(channel); }
    @GetMapping("/quotations/{id}")
    public Quotation quotation(@PathVariable Long id) { return service.getQuotation(id); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @PostMapping("/quotations")
    public Quotation createQuotation(@RequestBody QuotationRequest r, Authentication a) { return service.createQuotation(r, user(a)); }
    @PutMapping("/quotations/{id}")
    public Quotation updateQuotation(@PathVariable Long id, @RequestBody QuotationRequest r) { return service.updateQuotation(id, r); }
<<<<<<< HEAD
    @PutMapping("/quotations/{id}/status")
    public Quotation quotationStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.setQuotationStatus(id, body.getOrDefault("status", "DRAFT"));
    }
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @DeleteMapping("/quotations/{id}")
    public void deleteQuotation(@PathVariable Long id) { service.deleteQuotation(id); }

    /* ---- tenders ---- */
    @GetMapping("/tenders")
    public List<Tender> tenders() { return service.tenders(); }
    @GetMapping("/tenders/{id}")
    public Tender tender(@PathVariable Long id) { return service.getTender(id); }
    @PostMapping("/tenders")
    public Tender createTender(@RequestBody TenderRequest r, Authentication a) { return service.createTender(r, user(a)); }
    @PutMapping("/tenders/{id}")
    public Tender updateTender(@PathVariable Long id, @RequestBody TenderRequest r) { return service.updateTender(id, r); }
    @PutMapping("/tenders/{id}/outcome")
    public Tender outcome(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.setTenderOutcome(id, body.getOrDefault("outcome", "OPEN"), body.get("reason"));
    }
    @DeleteMapping("/tenders/{id}")
    public void deleteTender(@PathVariable Long id) { service.deleteTender(id); }
    @PostMapping("/tenders/{id}/readings")
    public Tender addReading(@PathVariable Long id, @RequestBody TenderReadingRequest r) { return service.addReading(id, r); }
    @DeleteMapping("/tenders/{id}/readings/{readingId}")
    public Tender deleteReading(@PathVariable Long id, @PathVariable Long readingId) { return service.deleteReading(id, readingId); }

    /* ---- bid bonds ---- */
    @GetMapping("/bonds")
    public List<BidBond> bonds() { return service.bonds(); }
    @PostMapping("/bonds")
    public BidBond createBond(@RequestBody BidBondRequest r, Authentication a) { return service.createBond(r, user(a)); }
    @PutMapping("/bonds/{id}")
    public BidBond updateBond(@PathVariable Long id, @RequestBody BidBondRequest r) { return service.updateBond(id, r); }
    @PutMapping("/bonds/{id}/status")
    public BidBond bondStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.setBondStatus(id, body.getOrDefault("status", "ACTIVE"));
    }
    @DeleteMapping("/bonds/{id}")
    public void deleteBond(@PathVariable Long id) { service.deleteBond(id); }

    /* ---- purchase order summary ---- */
    @GetMapping("/pos")
    public List<PurchaseOrderSummary> pos() { return service.pos(); }
    @PostMapping("/pos")
    public PurchaseOrderSummary createPo(@RequestBody PurchaseOrderSummaryRequest r, Authentication a) { return service.createPo(r, user(a)); }
    @PutMapping("/pos/{id}")
    public PurchaseOrderSummary updatePo(@PathVariable Long id, @RequestBody PurchaseOrderSummaryRequest r) { return service.updatePo(id, r); }
    @DeleteMapping("/pos/{id}")
    public void deletePo(@PathVariable Long id) { service.deletePo(id); }

    /* ---- commission ---- */
    @GetMapping("/commissions")
    public List<Commission> commissions() { return service.commissions(); }
    @PostMapping("/commissions")
    public Commission createCommission(@RequestBody CommissionRequest r, Authentication a) { return service.createCommission(r, user(a)); }
    @PutMapping("/commissions/{id}")
    public Commission updateCommission(@PathVariable Long id, @RequestBody CommissionRequest r) { return service.updateCommission(id, r); }
    @PutMapping("/commissions/{id}/pay")
    public Commission pay(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return service.payCommission(id, body.getOrDefault("paidMethod", ""));
    }
    @DeleteMapping("/commissions/{id}")
    public void deleteCommission(@PathVariable Long id) { service.deleteCommission(id); }
}
