package com.micron.backend.controller;

import com.micron.backend.dto.AddItemRequest;
import com.micron.backend.dto.ItemDetailDto;
import com.micron.backend.entity.Item;
import com.micron.backend.service.ItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/items")
@RequiredArgsConstructor
public class ItemController {

    private final ItemService itemService;

    /** 04 Product - search by serial, customer/company name, invoice, brand, model. */
    @GetMapping("/search")
    public List<Item> search(@RequestParam(required = false) String q) {
        return itemService.search(q);
    }

    /** Warranty details, product details, source, and completed-repair history with officer. */
    @GetMapping("/{id}")
    public ItemDetailDto detail(@PathVariable Long id) {
        return itemService.detail(id);
    }

    /** Section to add products, serials, qty and other details (invoice lock supported). */
    @PostMapping
    public Item add(@RequestBody AddItemRequest request) {
        return itemService.add(request);
    }

    /** Employee edit: update product details one by one (invoice lock respected). */
    @PutMapping("/{id}")
    public Item update(@PathVariable Long id, @RequestBody AddItemRequest request) {
        return itemService.update(id, request);
    }
}