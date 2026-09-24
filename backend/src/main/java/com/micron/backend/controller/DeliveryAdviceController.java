package com.micron.backend.controller;

import com.micron.backend.dto.DeliveryAdviceDto;
import com.micron.backend.dto.DeliveryAdviceRequest;
import com.micron.backend.service.DeliveryAdviceService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/delivery-advice")
@RequiredArgsConstructor
public class DeliveryAdviceController {

    private final DeliveryAdviceService service;

    @GetMapping
    public List<DeliveryAdviceDto> all() { return service.all(); }

    @GetMapping("/{id}")
    public DeliveryAdviceDto getOne(@PathVariable Long id) { return service.getOne(id); }

    @PostMapping
    public DeliveryAdviceDto create(@RequestBody DeliveryAdviceRequest r) { return service.create(r); }

    @PutMapping("/{id}")
    public DeliveryAdviceDto update(@PathVariable Long id, @RequestBody DeliveryAdviceRequest r) {
        return service.update(id, r);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) { service.delete(id); }
}