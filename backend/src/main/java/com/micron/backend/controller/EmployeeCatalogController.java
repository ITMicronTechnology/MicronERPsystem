package com.micron.backend.controller;

import com.micron.backend.entity.Item;
import com.micron.backend.entity.Warehouse;
import com.micron.backend.service.StoreService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Read-only catalog lookups for the employee stock-request form. /api/inv/**
 * is restricted to inventory/admin roles, so employees can't call it directly
 * — but they need to pick an item and (optionally) a warehouse when filing a
 * request. These two endpoints expose nothing beyond a plain list (no cost
 * prices, no stock mutation), open to any authenticated user.
 */
@RestController
@RequestMapping("/api/employee/catalog")
@RequiredArgsConstructor
public class EmployeeCatalogController {

    private final StoreService service;

    @GetMapping("/items")
    public List<Item> items() { return service.employeeItems(); }

    @GetMapping("/warehouses")
    public List<Warehouse> warehouses() { return service.employeeWarehouses(); }
}