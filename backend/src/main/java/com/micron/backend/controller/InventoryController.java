package com.micron.backend.controller;

import com.micron.backend.dto.*;
import com.micron.backend.entity.*;
import com.micron.backend.service.InventoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Phase 2 — Catalog & Inventory API.
 * Protected by SecurityConfig: /api/inv/** requires SYSTEM_ADMIN, ADMIN,
 * PROCUREMENT_OFFICER or LOGISTICS_OFFICER.
 */
@RestController
@RequestMapping("/api/inv")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService service;

    /* ---------- Overview ---------- */
    @GetMapping("/overview")
    public InvOverviewResponse overview() { return service.overview(); }

    /* ---------- Categories ---------- */
    @GetMapping("/categories")
    public List<ProductCategory> categories() { return service.allCategories(); }
    @PostMapping("/categories")
    public ProductCategory createCategory(@RequestBody ProductCategory c) { return service.createCategory(c); }
    @PutMapping("/categories/{id}")
    public ProductCategory updateCategory(@PathVariable Long id, @RequestBody ProductCategory c) { return service.updateCategory(id, c); }
    @DeleteMapping("/categories/{id}")
    public void deleteCategory(@PathVariable Long id) { service.deleteCategory(id); }

    /* ---------- Brands ---------- */
    @GetMapping("/brands")
    public List<Brand> brands() { return service.allBrands(); }
    @PostMapping("/brands")
    public Brand createBrand(@RequestBody Brand b) { return service.createBrand(b); }
    @PutMapping("/brands/{id}")
    public Brand updateBrand(@PathVariable Long id, @RequestBody Brand b) { return service.updateBrand(id, b); }
    @DeleteMapping("/brands/{id}")
    public void deleteBrand(@PathVariable Long id) { service.deleteBrand(id); }

    /* ---------- Product types ---------- */
    @GetMapping("/types")
    public List<ProductType> types() { return service.allTypes(); }
    @PostMapping("/types")
    public ProductType createType(@RequestBody ProductType t) { return service.createType(t); }
    @PutMapping("/types/{id}")
    public ProductType updateType(@PathVariable Long id, @RequestBody ProductType t) { return service.updateType(id, t); }
    @DeleteMapping("/types/{id}")
    public void deleteType(@PathVariable Long id) { service.deleteType(id); }

    /* ---------- Warehouses ---------- */
    @GetMapping("/warehouses")
    public List<Warehouse> warehouses() { return service.allWarehouses(); }
    @PostMapping("/warehouses")
    public Warehouse createWarehouse(@RequestBody Warehouse w) { return service.createWarehouse(w); }
    @PutMapping("/warehouses/{id}")
    public Warehouse updateWarehouse(@PathVariable Long id, @RequestBody Warehouse w) { return service.updateWarehouse(id, w); }
    @DeleteMapping("/warehouses/{id}")
    public void deleteWarehouse(@PathVariable Long id) { service.deleteWarehouse(id); }

    /* ---------- Items ---------- */
    @GetMapping("/items")
    public List<Item> items() { return service.allItems(); }

    /**
     * Next auto item code for a category/brand pair, e.g. LAP-DEL-0001.
     * Called by the Stock page while the user fills the form so the code shown
     * is the code that will actually be issued.
     *
<<<<<<< HEAD
     * Declared before "/items/{id}": literal paths cannot be swallowed by the
     * path variable because Spring prefers exact matches, but keeping the
     * order makes that guarantee obvious.
=======
     * NOTE: declared before "/items/{id}" is irrelevant for GET here (no GET by
     * id exists), but the literal path also cannot collide with it because
     * Spring prefers exact matches over path variables.
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
     */
    @GetMapping("/items/next-code")
    public Map<String, String> nextItemCode(@RequestParam(required = false) String category,
                                            @RequestParam(required = false) String brand) {
        return Map.of("itemCode", service.nextItemCode(category, brand));
    }

    /** Next unique 12-digit office serial (YYMMDD + daily sequence). */
    @GetMapping("/items/next-office-serial")
    public Map<String, String> nextOfficeSerial() {
        return Map.of("officeSerialNo", service.nextOfficeSerial());
    }

<<<<<<< HEAD
    /** Item details for the Stock page. */
    @GetMapping("/items/{id}")
    public Item item(@PathVariable Long id) { return service.getItem(id); }

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @PostMapping("/items")
    public Item createItem(@RequestBody ItemUpsertRequest r) { return service.createItem(r); }
    @PutMapping("/items/{id}")
    public Item updateItem(@PathVariable Long id, @RequestBody ItemUpsertRequest r) { return service.updateItem(id, r); }
    @DeleteMapping("/items/{id}")
    public void deleteItem(@PathVariable Long id) { service.deleteItem(id); }

    /* ---------- Stock ---------- */
    @GetMapping("/stock")
    public List<ItemStockSummary> stock() { return service.stockSummary(); }
    @GetMapping("/stock/item/{itemId}")
    public ItemStockSummary stockForItem(@PathVariable Long itemId) { return service.stockForItem(itemId); }
    @GetMapping("/stock/low")
    public List<ItemStockSummary> lowStock() { return service.lowStock(); }

    /* ---------- Transactions ---------- */
    @GetMapping("/transactions")
    public List<StockTransaction> transactions(@RequestParam(required = false) Long itemId) {
        return itemId != null ? service.transactionsForItem(itemId) : service.recentTransactions();
    }
    @PostMapping("/transactions")
    public StockTransaction record(@RequestBody StockTxnRequest r, Authentication auth) {
        return service.record(r, auth != null ? auth.getName() : "system");
    }
    @PostMapping("/transfer")
    public List<StockTransaction> transfer(@RequestBody TransferRequest r, Authentication auth) {
        return service.transfer(r, auth != null ? auth.getName() : "system");
    }

    /* ---------- Serial numbers ---------- */
    @GetMapping("/serials")
    public List<SerialNumber> serials(@RequestParam(required = false) String q,
                                      @RequestParam(required = false) Long itemId,
                                      @RequestParam(required = false) String status) {
        return service.searchSerials(q, itemId, status);
    }
    @PutMapping("/serials/{id}")
    public SerialNumber updateSerial(@PathVariable Long id, @RequestBody SerialNumber r) {
        return service.updateSerial(id, r);
    }
}
