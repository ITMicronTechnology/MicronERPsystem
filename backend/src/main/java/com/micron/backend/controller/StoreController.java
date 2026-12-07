package com.micron.backend.controller;

import com.micron.backend.dto.*;
import com.micron.backend.entity.*;
import com.micron.backend.service.StoreService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Phase 8 — Stores. /api/store/** → SYSTEM_ADMIN, ADMIN, LOGISTICS_OFFICER. */
@RestController
@RequestMapping("/api/store")
@RequiredArgsConstructor
public class StoreController {

    private final StoreService service;
    private static String user(Authentication a) { return a != null ? a.getName() : "store"; }

    /* ---- dashboard ---- */
    @GetMapping("/dashboard")
    public StoreDashboardResponse dashboard() { return service.dashboard(); }

    /* ---- serials + barcode + sticker ---- */
    @PostMapping("/serials/generate")
    public List<SerialNumber> generate(@RequestBody SerialGenerateRequest r) { return service.generateSerials(r); }
    @GetMapping("/serials/{id}/sticker")
    public StickerData sticker(@PathVariable Long id) { return service.sticker(id); }
    @PutMapping("/serials/{id}/barcode")
    public SerialNumber ensureBarcode(@PathVariable Long id) { return service.ensureBarcode(id); }
    @PutMapping("/serials/{id}/printed")
    public SerialNumber markPrinted(@PathVariable Long id) { return service.markStickerPrinted(id); }

    /* ---- stock requests ---- */
    @GetMapping("/requests")
    public List<StockRequest> requests() { return service.requests(); }
    @PostMapping("/requests")
<<<<<<< HEAD
    public List<StockRequest> createRequest(@RequestBody StockRequestRequest r) { return service.createRequests(r); }
=======
    public StockRequest createRequest(@RequestBody StockRequestRequest r) { return service.createRequest(r); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @PutMapping("/requests/{id}")
    public StockRequest updateRequest(@PathVariable Long id, @RequestBody StockRequestRequest r) { return service.updateRequest(id, r); }
    @PutMapping("/requests/{id}/decide")
    public StockRequest decide(@PathVariable Long id, @RequestBody Map<String, String> body, Authentication a) {
        return service.decideRequest(id, body.getOrDefault("action", ""), user(a));
    }
    @DeleteMapping("/requests/{id}")
    public void deleteRequest(@PathVariable Long id) { service.deleteRequest(id); }

    /* ---- transfers ---- */
    @GetMapping("/transfers")
    public List<StockTransfer> transfers() { return service.transfers(); }
    @PostMapping("/transfers")
<<<<<<< HEAD
    public List<StockTransfer> createTransfer(@RequestBody StockTransferRequest r) { return service.createTransfers(r); }

    /** What a warehouse can still give for each item: on hand minus pending transfers out. */
    @GetMapping("/transfers/available")
    public java.util.Map<Long, Integer> transferAvailable(@RequestParam Long warehouseId) { return service.transferAvailable(warehouseId); }
=======
    public StockTransfer createTransfer(@RequestBody StockTransferRequest r) { return service.createTransfer(r); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @PutMapping("/transfers/{id}/complete")
    public StockTransfer complete(@PathVariable Long id, Authentication a) { return service.completeTransfer(id, user(a)); }
    @PutMapping("/transfers/{id}/cancel")
    public StockTransfer cancel(@PathVariable Long id) { return service.cancelTransfer(id); }
    @DeleteMapping("/transfers/{id}")
    public void deleteTransfer(@PathVariable Long id) { service.deleteTransfer(id); }

    /* ---- delivery advice ---- */
    @GetMapping("/advices")
<<<<<<< HEAD
    public List<DeliveryAdviceDto> advices() { return service.advices(); }
    @GetMapping("/advices/{id}")
    public DeliveryAdviceDto advice(@PathVariable Long id) { return service.getAdvice(id); }
    @PostMapping("/advices")
    public DeliveryAdviceDto createAdvice(@RequestBody DeliveryAdviceRequest r, Authentication a) { return service.createAdvice(r, user(a)); }
    @PutMapping("/advices/{id}")
    public DeliveryAdviceDto updateAdvice(@PathVariable Long id, @RequestBody DeliveryAdviceRequest r, Authentication a) { return service.updateAdvice(id, r, user(a)); }
=======
    public List<DeliveryAdvice> advices() { return service.advices(); }
    @GetMapping("/advices/{id}")
    public DeliveryAdvice advice(@PathVariable Long id) { return service.getAdvice(id); }
    @PostMapping("/advices")
    public DeliveryAdvice createAdvice(@RequestBody DeliveryAdviceRequest r, Authentication a) { return service.createAdvice(r, user(a)); }
    @PutMapping("/advices/{id}")
    public DeliveryAdvice updateAdvice(@PathVariable Long id, @RequestBody DeliveryAdviceRequest r, Authentication a) { return service.updateAdvice(id, r, user(a)); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @DeleteMapping("/advices/{id}")
    public void deleteAdvice(@PathVariable Long id) { service.deleteAdvice(id); }
}
