package com.micron.backend.controller;

import com.micron.backend.dto.ProductReturnRequest;
import com.micron.backend.dto.ReturnDetailResponse;
import com.micron.backend.entity.ProductReturn;
import com.micron.backend.service.ItReturnsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Returns for the IT portal. Sits under /api/cm so the existing rule opens it
 * to IT_OFFICER, IT_ADMIN and admins - the same register the Customer
 * Management screens use, with repair history attached.
 */
@RestController
@RequestMapping("/api/cm/returns")
@RequiredArgsConstructor
public class ItReturnsController {

    private final ItReturnsService service;

    /** q searches return no, product, serial, related job no and customer. */
    @GetMapping
    public List<ProductReturn> returns(@RequestParam(required = false) String q) { return service.list(q); }

    /** Return details: customer, reason and the unit's repair history. */
    @GetMapping("/{id}")
    public ReturnDetailResponse detail(@PathVariable Long id) { return service.detail(id); }

    @PostMapping
    public ProductReturn create(@RequestBody ProductReturnRequest r) { return service.create(r); }

    @PutMapping("/{id}")
    public ProductReturn update(@PathVariable Long id, @RequestBody ProductReturnRequest r) {
        return service.update(id, r);
    }
}
