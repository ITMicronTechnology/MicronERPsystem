package com.micron.backend.controller;

import com.micron.backend.dto.RepairItemDto;
import com.micron.backend.dto.SupplierStatsResponse;
import com.micron.backend.service.RepairItemsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * The parts of the admin "Stocks" section that are not stock rows: repair
 * items and their history, plus the supplier ranking for the Suppliers page.
 *
 * Shares the /api/admin base with AdminController - the sub-paths do not
 * collide - so the existing SYSTEM_ADMIN + ADMIN rule already covers it.
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminStockController {

    private final RepairItemsService service;

    /** Units currently in for repair. q searches job no, customer, product, serial, invoice or officer. */
    @GetMapping("/repair-items")
    public List<RepairItemDto> repairItems(@RequestParam(required = false) String q) {
        return service.repairItems(q);
    }

    /** Repairs that are finished. Same search. */
    @GetMapping("/repair-items/history")
    public List<RepairItemDto> repairHistory(@RequestParam(required = false) String q) {
        return service.repairHistory(q);
    }

    /** Which suppliers supplied the most, this month and this year. */
    @GetMapping("/supplier-stats")
    public SupplierStatsResponse supplierStats() { return service.supplierStats(); }
}
