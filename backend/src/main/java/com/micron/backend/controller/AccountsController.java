package com.micron.backend.controller;

import com.micron.backend.dto.AccountsStockRow;
import com.micron.backend.entity.StockTransaction;
import com.micron.backend.entity.Warehouse;
import com.micron.backend.service.AccountsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * The Accounts section — read-only stock visibility with filters, search,
 * CSV export (done client-side from this payload) and a details pop-up.
 * Accounts never writes stock, so there are no POST/PUT/DELETE endpoints here.
 */
@RestController
@RequestMapping("/api/accounts")
@RequiredArgsConstructor
public class AccountsController {

    private final AccountsService service;

    /** Stock rows, filtered by item text, store, created-date range and quantity. */
    @GetMapping("/stock")
    public List<AccountsStockRow> stock(@RequestParam(required = false) String q,
                                        @RequestParam(required = false) Long warehouseId,
                                        @RequestParam(required = false) String from,
                                        @RequestParam(required = false) String to,
                                        @RequestParam(required = false) Integer minQty,
                                        @RequestParam(required = false) Integer maxQty,
                                        @RequestParam(required = false) Boolean lowOnly) {
        return service.stock(q, warehouseId, from, to, minQty, maxQty, lowOnly);
    }

    /** Movement history for one item, shown inside the details pop-up. */
    @GetMapping("/stock/{itemId}/history")
    public List<StockTransaction> history(@PathVariable Long itemId,
                                          @RequestParam(defaultValue = "25") int limit) {
        return service.itemHistory(itemId, limit);
    }

    /** The whole movement log — the Stock History tab. */
    @GetMapping("/stock/history")
    public List<StockTransaction> history(@RequestParam(required = false) String q,
                                          @RequestParam(required = false) Long warehouseId,
                                          @RequestParam(required = false) String type,
                                          @RequestParam(required = false) String from,
                                          @RequestParam(required = false) String to,
                                          @RequestParam(defaultValue = "500") int limit) {
        return service.history(q, warehouseId, type, from, to, limit);
    }

    /** Stores, for the filter dropdown. */
    @GetMapping("/warehouses")
    public List<Warehouse> warehouses() { return service.warehouses(); }
}
