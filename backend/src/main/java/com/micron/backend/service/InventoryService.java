package com.micron.backend.service;

import com.micron.backend.dto.*;
import com.micron.backend.entity.*;
import com.micron.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Phase 2 — Catalog & Inventory.
 * Stock is never edited directly: every change is a StockTransaction that
 * updates the Stock row, blocks negative balances, keeps Item.quantity in
 * sync (total across warehouses) and registers/checks-out serial numbers.
 */
@Service
@RequiredArgsConstructor
public class InventoryService {

    private final ProductCategoryRepository categoryRepo;
    private final BrandRepository brandRepo;
    private final ProductTypeRepository typeRepo;
    private final WarehouseRepository warehouseRepo;
    private final ItemRepository itemRepo;
    private final SupplierRepository supplierRepo;
    private final StockRepository stockRepo;
    private final SerialNumberRepository serialRepo;
    private final StockTransactionRepository txnRepo;
<<<<<<< HEAD
    private final StockRequestRepository requestRepo;
    private final StockTransferRepository transferRepo;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

    /* ==================== Overview ==================== */

    public InvOverviewResponse overview() {
        long lowStock = itemRepo.findAll().stream()
                .filter(i -> i.getReorderLevel() != null
                        && stockRepo.totalForItem(i.getId()) <= i.getReorderLevel())
                .count();
        return new InvOverviewResponse(
                itemRepo.count(), categoryRepo.count(), brandRepo.count(),
                typeRepo.count(), warehouseRepo.count(),
                stockRepo.totalUnits(),
                serialRepo.findByStatusOrderByCreatedAtDesc(SerialStatus.IN_STOCK).size(),
                lowStock,
                txnRepo.findTop50ByOrderByCreatedAtDesc().stream().limit(10).toList());
    }

    /* ==================== Catalog: categories / brands / types ==================== */

    public List<ProductCategory> allCategories() { return categoryRepo.findAll(Sort.by("categoryName")); }
    public ProductCategory createCategory(ProductCategory c) {
        c.setId(null);
        categoryRepo.findByCategoryNameIgnoreCase(c.getCategoryName())
                .ifPresent(x -> { throw new IllegalArgumentException("Category already exists: " + c.getCategoryName()); });
        return categoryRepo.save(c);
    }
    public ProductCategory updateCategory(Long id, ProductCategory c) {
        ProductCategory cur = categoryRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + id));
        cur.setCategoryName(c.getCategoryName());
        cur.setDescription(c.getDescription());
        if (c.getStatus() != null && !c.getStatus().isBlank()) cur.setStatus(c.getStatus());
        return categoryRepo.save(cur);
    }
    public void deleteCategory(Long id) {
        try { categoryRepo.deleteById(id); categoryRepo.flush(); }
        catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException("Category is used by items - unlink them first.");
        }
    }

    public List<Brand> allBrands() { return brandRepo.findAll(Sort.by("brandName")); }
    public Brand createBrand(Brand b) {
        b.setId(null);
        brandRepo.findByBrandNameIgnoreCase(b.getBrandName())
                .ifPresent(x -> { throw new IllegalArgumentException("Brand already exists: " + b.getBrandName()); });
        return brandRepo.save(b);
    }
    public Brand updateBrand(Long id, Brand b) {
        Brand cur = brandRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Brand not found: " + id));
        cur.setBrandName(b.getBrandName());
        cur.setDescription(b.getDescription());
        if (b.getStatus() != null && !b.getStatus().isBlank()) cur.setStatus(b.getStatus());
        return brandRepo.save(cur);
    }
    public void deleteBrand(Long id) {
        try { brandRepo.deleteById(id); brandRepo.flush(); }
        catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException("Brand is used by items - unlink them first.");
        }
    }

    public List<ProductType> allTypes() { return typeRepo.findAll(Sort.by("typeName")); }
    public ProductType createType(ProductType t) {
        t.setId(null);
        typeRepo.findByTypeNameIgnoreCase(t.getTypeName())
                .ifPresent(x -> { throw new IllegalArgumentException("Product type already exists: " + t.getTypeName()); });
        return typeRepo.save(t);
    }
    public ProductType updateType(Long id, ProductType t) {
        ProductType cur = typeRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Product type not found: " + id));
        cur.setTypeName(t.getTypeName());
        cur.setDescription(t.getDescription());
        if (t.getStatus() != null && !t.getStatus().isBlank()) cur.setStatus(t.getStatus());
        return typeRepo.save(cur);
    }
    public void deleteType(Long id) {
        try { typeRepo.deleteById(id); typeRepo.flush(); }
        catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException("Product type is used by items - unlink them first.");
        }
    }

    /* ==================== Warehouses ==================== */

<<<<<<< HEAD
    /**
     * Active stores only - Maharagama, Seeduwa and Head Office. A retired
     * legacy warehouse stays in the table (its stock rows still reference it)
     * but is never offered in a dropdown again.
     */
    public List<Warehouse> allWarehouses() {
        return warehouseRepo.findAll(Sort.by("warehouseName")).stream()
                .filter(w -> !"Inactive".equalsIgnoreCase(w.getStatus()))
                .toList();
    }
=======
    public List<Warehouse> allWarehouses() { return warehouseRepo.findAll(Sort.by("warehouseName")); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    public Warehouse createWarehouse(Warehouse w) {
        w.setId(null);
        warehouseRepo.findByWarehouseNameIgnoreCase(w.getWarehouseName())
                .ifPresent(x -> { throw new IllegalArgumentException("Warehouse already exists: " + w.getWarehouseName()); });
        return warehouseRepo.save(w);
    }
    public Warehouse updateWarehouse(Long id, Warehouse w) {
        Warehouse cur = warehouseRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Warehouse not found: " + id));
        cur.setWarehouseName(w.getWarehouseName());
        cur.setLocation(w.getLocation());
        cur.setDescription(w.getDescription());
        if (w.getStatus() != null && !w.getStatus().isBlank()) cur.setStatus(w.getStatus());
        return warehouseRepo.save(cur);
    }
    public void deleteWarehouse(Long id) {
        try { warehouseRepo.deleteById(id); warehouseRepo.flush(); }
        catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException("Warehouse has stock or transactions - empty it first.");
        }
    }

    /* ==================== Items (Phase 2 CRUD) ==================== */

    public List<Item> allItems() { return itemRepo.findAll(Sort.by("name")); }

<<<<<<< HEAD
    /** Single item by id - used by the Stock page when opening item details. */
    public Item getItem(Long id) {
        return itemRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Item not found: " + id));
    }

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Transactional
    public Item createItem(ItemUpsertRequest r) {
        Item item = applyItem(new Item(), r);

        /* Item code: category/brand sequence when the Stock page supplied a
         * category, otherwise the original flat ITM-#### sequence so the admin
         * inventory page behaves exactly as before. */
        String category = firstNonBlank(r.category(),
                item.getCategoryRef() != null ? item.getCategoryRef().getCategoryName() : null,
                item.getCategory());
        item.setItemCode(category == null || category.isBlank()
                ? nextItemCode()
                : nextItemCode(category, firstNonBlank(r.brand(), item.getBrand())));

        /* Office serial: honour a valid unused one from the form, else issue a
         * fresh one so every stock item always has an internal asset number. */
        String office = r.officeSerialNo() == null ? "" : r.officeSerialNo().trim();
        if (office.isEmpty() || itemRepo.existsByOfficeSerialNo(office)) {
            office = nextOfficeSerial();
        }
        item.setOfficeSerialNo(office);

        item.setQuantity(0);   // stock arrives only through transactions
        return itemRepo.save(item);
    }

    @Transactional
    public Item updateItem(Long id, ItemUpsertRequest r) {
        Item item = itemRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Item not found: " + id));
        applyItem(item, r);

        /* Office serial is write-once: assign it if the record does not have one
         * yet (older rows, or an admin filling it in), but never silently
         * reassign an asset number that stickers have already been printed
         * with. A value already taken by a different item is rejected. */
        String office = r.officeSerialNo() == null ? "" : r.officeSerialNo().trim();
        if (!office.isEmpty() && !office.equals(item.getOfficeSerialNo())) {
            if (item.getOfficeSerialNo() != null && !item.getOfficeSerialNo().isBlank()) {
                throw new IllegalArgumentException(
                        "Office serial " + item.getOfficeSerialNo() + " is already assigned to this item.");
            }
            if (itemRepo.existsByOfficeSerialNo(office)) {
                throw new IllegalArgumentException("Office serial " + office + " is already in use.");
            }
            item.setOfficeSerialNo(office);
        }
        return itemRepo.save(item);
    }

<<<<<<< HEAD
    /**
     * Delete an item. An item still in use (stock, serials, movements, requests
     * or transfers) must be set Inactive first; deleting an Inactive item then
     * removes those records with it, so the delete always goes through.
     */
    @org.springframework.transaction.annotation.Transactional
    public void deleteItem(Long id) {
        Item item = itemRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Item not found: " + id));

        List<Stock> stock = stockRepo.findByItemId(id);
        List<SerialNumber> serials = serialRepo.findByItemId(id);
        List<StockTransaction> txns = txnRepo.findByItemIdOrderByCreatedAtDesc(id);
        List<StockRequest> requests = requestRepo.findByItemId(id);
        List<StockTransfer> transfers = transferRepo.findByItemId(id);
        boolean inUse = !stock.isEmpty() || !serials.isEmpty() || !txns.isEmpty()
                || !requests.isEmpty() || !transfers.isEmpty();

        if (inUse && !"Inactive".equalsIgnoreCase(item.getStatus())) {
            throw new IllegalArgumentException(
                    "This item has stock, serials or stock movements. Set its status to Inactive and save, "
                            + "then delete it - its stock records are removed with it.");
        }

        try {
            if (inUse) {
                transferRepo.deleteAll(transfers);
                requestRepo.deleteAll(requests);
                txnRepo.deleteAll(txns);
                serialRepo.deleteAll(serials);
                stockRepo.deleteAll(stock);
                itemRepo.flush();
            }
            itemRepo.delete(item);
            itemRepo.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException(
                    "This item is still used by another record (for example an order or job) and cannot be deleted. "
                            + "Keep it Inactive instead.");
=======
    public void deleteItem(Long id) {
        try { itemRepo.deleteById(id); itemRepo.flush(); }
        catch (DataIntegrityViolationException ex) {
            throw new IllegalArgumentException(
                    "Item has stock, serials or transactions - set status Inactive instead.");
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        }
    }

    private Item applyItem(Item item, ItemUpsertRequest r) {
        if (r.name() == null || r.name().isBlank())
            throw new IllegalArgumentException("Item name is required");
        item.setName(r.name());
        if (r.categoryId() != null) {
            ProductCategory c = categoryRepo.findById(r.categoryId())
                    .orElseThrow(() -> new IllegalArgumentException("Category not found: " + r.categoryId()));
            item.setCategoryRef(c);
            item.setCategory(c.getCategoryName());     // keep legacy text in sync
        }
        if (r.brandId() != null) {
            Brand b = brandRepo.findById(r.brandId())
                    .orElseThrow(() -> new IllegalArgumentException("Brand not found: " + r.brandId()));
            item.setBrandRef(b);
            item.setBrand(b.getBrandName());
        }
        if (r.typeId() != null) {
            ProductType t = typeRepo.findById(r.typeId())
                    .orElseThrow(() -> new IllegalArgumentException("Product type not found: " + r.typeId()));
            item.setTypeRef(t);
        }

        /* ---- catalog by name (Store > Stock page) -------------------------
         * Resolve the dropdown text to a real catalog row, creating it the
         * first time a category or brand is used. This keeps categoryRef /
         * brandRef populated so the admin inventory pages, filters and
         * reports show everything added from the Stock page. Ids above win
         * when both forms are supplied. */
        if (r.categoryId() == null && isNotBlank(r.category())) {
            String cname = r.category().trim();
            ProductCategory c = categoryRepo.findByCategoryNameIgnoreCase(cname)
                    .orElseGet(() -> categoryRepo.save(
                            ProductCategory.builder().categoryName(cname).build()));
            item.setCategoryRef(c);
            item.setCategory(c.getCategoryName());
        }
        if (r.brandId() == null && isNotBlank(r.brand())) {
            String bname = r.brand().trim();
            Brand b = brandRepo.findByBrandNameIgnoreCase(bname)
                    .orElseGet(() -> brandRepo.save(
                            Brand.builder().brandName(bname).build()));
            item.setBrandRef(b);
            item.setBrand(b.getBrandName());
        }
        if (isNotBlank(r.productType())) item.setProductType(r.productType().trim());
        if (isNotBlank(r.serial())) item.setSerial(r.serial().trim());

        item.setModelNo(r.modelNo());
        item.setDescription(r.description());
        item.setWarrantyYears(r.warrantyYears());
        item.setWarrantyMonths(r.warrantyMonths());
        item.setCostPrice(r.costPrice());
        item.setSellingPrice(r.sellingPrice());
        item.setReorderLevel(r.reorderLevel());
        if (r.status() != null && !r.status().isBlank()) item.setStatus(r.status());
        SourceType st = parseSourceType(r.sourceType());
        if (st != null) item.setSourceType(st);
        if (r.supplierId() != null) {
            item.setSupplier(supplierRepo.findById(r.supplierId())
                    .orElseThrow(() -> new IllegalArgumentException("Supplier not found: " + r.supplierId())));
        }
        if (r.sourceName() != null) item.setSourceName(r.sourceName());
        if (r.emi() != null) item.setEmi(r.emi());
        if (r.invoice() != null && !item.isInvoiceLocked()) item.setInvoice(r.invoice());

        /* ---- office internal barcode / asset sticker ---- */
        if (isNotBlank(r.barcodeFormat())) item.setBarcodeFormat(r.barcodeFormat().trim());
        if (isNotBlank(r.stickerSizeKey())) item.setStickerSizeKey(r.stickerSizeKey().trim());
        if (r.stickerWidthMm() != null) item.setStickerWidthMm(r.stickerWidthMm());
        if (r.stickerHeightMm() != null) item.setStickerHeightMm(r.stickerHeightMm());
        return item;
    }

    /* ---- small helpers shared by the item mapping above ---- */

    private static boolean isNotBlank(String s) { return s != null && !s.trim().isEmpty(); }

    private static String firstNonBlank(String... values) {
        for (String v : values) if (isNotBlank(v)) return v.trim();
        return null;
    }

    /**
     * Accepts "SUPPLIER", "supplier", "Third Party", "third-party" and blanks.
     * Returns null when nothing usable was supplied, so a blank field simply
     * leaves the existing value alone instead of failing the request.
     */
    private static SourceType parseSourceType(String raw) {
        if (!isNotBlank(raw)) return null;
        String v = raw.trim().toUpperCase().replace(' ', '_').replace('-', '_');
        try { return SourceType.valueOf(v); }
        catch (IllegalArgumentException ex) { return null; }
    }

    /** Public so the legacy Product-page flow can also assign codes. */
    public String generateItemCode() { return nextItemCode(); }

    /** Mark a serial SOLD (used by the Sales module after an invoice deducts stock). */
    public void markSerialSold(String serialNo, String reference) {
        serialRepo.findBySerialNoIgnoreCase(serialNo.trim()).ifPresent(sn -> {
            sn.setStatus(SerialStatus.SOLD);
            sn.setWarehouse(null);
            if (reference != null) sn.setReference(reference);
            serialRepo.save(sn);
        });
    }

    /** Look up a serial by its number (for warranty attachment). */
    public java.util.Optional<SerialNumber> findSerial(String serialNo) {
        return serialRepo.findBySerialNoIgnoreCase(serialNo == null ? "" : serialNo.trim());
    }

    /** Mark a serial RETURNED and (optionally) re-attach it to a warehouse. Used by the Returns module. */
    public void markSerialReturned(String serialNo, Warehouse warehouse, String reference) {
        serialRepo.findBySerialNoIgnoreCase(serialNo == null ? "" : serialNo.trim()).ifPresent(sn -> {
            sn.setStatus(SerialStatus.RETURNED);
            sn.setWarehouse(warehouse);
            if (reference != null) sn.setReference(reference);
            serialRepo.save(sn);
        });
    }

    /** Mark a serial SCRAPPED (returned but not put back into sellable stock). */
    public void markSerialScrapped(String serialNo, String reference) {
        serialRepo.findBySerialNoIgnoreCase(serialNo == null ? "" : serialNo.trim()).ifPresent(sn -> {
            sn.setStatus(SerialStatus.SCRAPPED);
            sn.setWarehouse(null);
            if (reference != null) sn.setReference(reference);
            serialRepo.save(sn);
        });
    }

    private String nextItemCode() {
        long n = itemRepo.count() + 1;
        String code;
        do { code = String.format("ITM-%04d", n++); }
        while (itemRepo.existsByItemCodeIgnoreCase(code));
        return code;
    }

    /* ==================== Item code / office serial (Stock module) ====================
     *
     * Item code format:  <CATEGORY>-<BRAND>-<SEQ>   e.g. LAP-DEL-0001
     * The prefixes below must stay identical to CATEGORY_PREFIX in the Stock
     * page, otherwise the preview shown while typing would not match the code
     * finally issued here.
     * =============================================================================== */

    private static final Map<String, String> CATEGORY_PREFIX = Map.of(
            "laptop", "LAP",
            "desktop", "DSK",
            "monitor", "MON",
            "printer", "PRN",
            "tv", "TVS",
            "computer accessories", "CAC",
            "printer accessories", "PAC",
            "cctv", "CCT",
            "other", "OTH"
    );

    /** Keyword fallback so free-text categories from older records still bucket sensibly. */
    private static String categoryPrefix(String category) {
        String v = category == null ? "" : category.trim().toLowerCase();
        if (v.isEmpty()) return "OTH";
        String exact = CATEGORY_PREFIX.get(v);
        if (exact != null) return exact;
        if (v.contains("printer") && v.contains("acc")) return "PAC";
        if (v.contains("toner") || v.contains("cartridge") || v.contains("ink")) return "PAC";
        if (v.contains("laptop") || v.contains("notebook")) return "LAP";
        if (v.contains("desktop") || v.contains("pc") || v.contains("workstation") || v.contains("server")) return "DSK";
        if (v.contains("monitor") || v.contains("display") || v.contains("screen")) return "MON";
        if (v.contains("printer") || v.contains("scanner") || v.contains("copier")) return "PRN";
        if (v.contains("tv") || v.contains("television")) return "TVS";
        if (v.contains("cctv") || v.contains("camera") || v.contains("dvr") || v.contains("nvr")) return "CCT";
        if (v.contains("accessor") || v.contains("cable") || v.contains("mouse") || v.contains("keyboard")) return "CAC";
        return "OTH";
    }

    /** First three alphanumerics of the brand, padded; "GEN" when absent. */
    private static String brandSegment(String brand) {
        String clean = (brand == null ? "" : brand).replaceAll("[^A-Za-z0-9]", "").toUpperCase();
        if (clean.isEmpty()) return "GEN";
        StringBuilder sb = new StringBuilder(clean.length() >= 3 ? clean.substring(0, 3) : clean);
        while (sb.length() < 3) sb.append('X');
        return sb.toString();
    }

    /** "LAP-DEL-" - the sequence-free part of the code. */
    public String itemCodePrefix(String category, String brand) {
        return categoryPrefix(category) + "-" + brandSegment(brand) + "-";
    }

    /**
     * Next item code for a category/brand pair. Continues the highest sequence
     * already issued under that prefix and re-checks uniqueness, so two people
     * adding stock at the same time cannot be handed the same code.
     */
    public String nextItemCode(String category, String brand) {
        String prefix = itemCodePrefix(category, brand);
        int next = 1;
        String max = itemRepo.maxItemCodeForPrefix(prefix);
        if (max != null && max.length() > prefix.length()) {
            try { next = Integer.parseInt(max.substring(prefix.length()).trim()) + 1; }
            catch (NumberFormatException ignored) { /* fall back to 1 and probe below */ }
        }
        String code;
        do { code = prefix + String.format("%04d", next++); }
        while (itemRepo.existsByItemCodeIgnoreCase(code));
        return code;
    }

    /**
     * Next office serial: 12 digits, YYMMDD + 6-digit daily sequence.
     * Digits-only keeps the Code 128 payload short enough to scan on a 20x10mm
     * label. Uniqueness is guaranteed by the unique index plus this probe.
     */
    public String nextOfficeSerial() {
        String day = java.time.LocalDate.now()
                .format(java.time.format.DateTimeFormatter.ofPattern("yyMMdd"));
        int next = 1;
        String max = itemRepo.maxOfficeSerialForDay(day);
        if (max != null && max.length() == 12) {
            try { next = Integer.parseInt(max.substring(6)) + 1; }
            catch (NumberFormatException ignored) { /* fall back to 1 */ }
        }
        String serial;
        do {
            if (next > 999_999) throw new IllegalStateException("Office serial sequence exhausted for " + day);
            serial = day + String.format("%06d", next++);
        } while (itemRepo.existsByOfficeSerialNo(serial));
        return serial;
    }

    /* ==================== Stock queries ==================== */

    public List<ItemStockSummary> stockSummary() {
        return itemRepo.findAll(Sort.by("name")).stream().map(this::summarize).toList();
    }

    public ItemStockSummary stockForItem(Long itemId) {
        Item item = itemRepo.findById(itemId)
                .orElseThrow(() -> new IllegalArgumentException("Item not found: " + itemId));
        return summarize(item);
    }

    public List<ItemStockSummary> lowStock() {
        return stockSummary().stream().filter(ItemStockSummary::lowStock).toList();
    }

    private ItemStockSummary summarize(Item item) {
        List<Stock> rows = stockRepo.findByItemId(item.getId());
        int total = rows.stream().mapToInt(Stock::getQuantity).sum();
        boolean low = item.getReorderLevel() != null && total <= item.getReorderLevel();
        return new ItemStockSummary(
                item.getId(), item.getItemCode(), item.getName(),
                item.getCategory(), item.getBrand(),
                item.getReorderLevel(), total, low,
                rows.stream().map(s2 -> new ItemStockSummary.WarehouseQty(
                        s2.getWarehouse().getId(), s2.getWarehouse().getWarehouseName(),
                        s2.getQuantity())).toList());
    }

    /* ==================== Stock transactions (the only way stock changes) ==================== */

    public List<StockTransaction> recentTransactions() { return txnRepo.findTop50ByOrderByCreatedAtDesc(); }
    public List<StockTransaction> transactionsForItem(Long itemId) { return txnRepo.findByItemIdOrderByCreatedAtDesc(itemId); }

    @Transactional
    public StockTransaction record(StockTxnRequest r, String performedBy) {
        TxnType type;
        try { type = TxnType.valueOf(r.txnType() == null ? "" : r.txnType().trim().toUpperCase()); }
        catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("txnType must be IN, OUT or ADJUSTMENT");
        }
        if (type == TxnType.TRANSFER_IN || type == TxnType.TRANSFER_OUT)
            throw new IllegalArgumentException("Use the /transfer endpoint for transfers");
        if (r.quantity() == null || r.quantity() == 0)
            throw new IllegalArgumentException("Quantity is required and non-zero");
        if ((type == TxnType.IN || type == TxnType.OUT || type == TxnType.OPENING) && r.quantity() < 0)
            throw new IllegalArgumentException(type + " quantity must be positive");

        Item item = itemRepo.findById(r.itemId())
                .orElseThrow(() -> new IllegalArgumentException("Item not found: " + r.itemId()));
        Warehouse wh = warehouseRepo.findById(r.warehouseId())
                .orElseThrow(() -> new IllegalArgumentException("Warehouse not found: " + r.warehouseId()));

        int delta = switch (type) {
            case IN, OPENING -> r.quantity();
            case OUT -> -r.quantity();
            case ADJUSTMENT -> r.quantity();          // signed
            default -> 0;
        };

        StockTransaction txn = applyDelta(item, wh, type, delta, r.reference(), r.remarks(), performedBy);

        /* serial handling */
        if (r.serials() != null && !r.serials().isEmpty()) {
            if (type == TxnType.IN || type == TxnType.OPENING) {
                for (StockTxnRequest.SerialEntry se : r.serials()) {
                    if (se.serialNo() == null || se.serialNo().isBlank()) continue;
                    if (serialRepo.existsBySerialNoIgnoreCase(se.serialNo().trim()))
                        throw new IllegalArgumentException("Serial already registered: " + se.serialNo());
                    serialRepo.save(SerialNumber.builder()
                            .serialNo(se.serialNo().trim())
                            .imei(se.imei())
                            .item(item).warehouse(wh)
                            .status(SerialStatus.IN_STOCK)
                            .warrantyStartDate(r.warrantyStartDate())
                            .warrantyEndDate(r.warrantyEndDate())
                            .reference(r.reference())
                            .build());
                }
            } else if (type == TxnType.OUT) {
                for (StockTxnRequest.SerialEntry se : r.serials()) {
                    SerialNumber sn = serialRepo.findBySerialNoIgnoreCase(se.serialNo().trim())
                            .orElseThrow(() -> new IllegalArgumentException("Serial not found: " + se.serialNo()));
                    if (sn.getStatus() != SerialStatus.IN_STOCK)
                        throw new IllegalArgumentException("Serial " + se.serialNo() + " is not in stock (" + sn.getStatus() + ")");
                    sn.setStatus(SerialStatus.OUT);
                    sn.setWarehouse(null);
                    sn.setReference(r.reference());
                    serialRepo.save(sn);
                }
            }
        }
        return txn;
    }

    @Transactional
    public List<StockTransaction> transfer(TransferRequest r, String performedBy) {
        if (r.quantity() == null || r.quantity() <= 0)
            throw new IllegalArgumentException("Transfer quantity must be positive");
        if (r.fromWarehouseId().equals(r.toWarehouseId()))
            throw new IllegalArgumentException("Source and destination warehouses are the same");

        Item item = itemRepo.findById(r.itemId())
                .orElseThrow(() -> new IllegalArgumentException("Item not found: " + r.itemId()));
        Warehouse from = warehouseRepo.findById(r.fromWarehouseId())
                .orElseThrow(() -> new IllegalArgumentException("Warehouse not found: " + r.fromWarehouseId()));
        Warehouse to = warehouseRepo.findById(r.toWarehouseId())
                .orElseThrow(() -> new IllegalArgumentException("Warehouse not found: " + r.toWarehouseId()));

        String ref = "TRF " + from.getWarehouseName() + " -> " + to.getWarehouseName();
        List<StockTransaction> pair = new ArrayList<>();
        pair.add(applyDelta(item, from, TxnType.TRANSFER_OUT, -r.quantity(), ref, r.remarks(), performedBy));
        pair.add(applyDelta(item, to, TxnType.TRANSFER_IN, r.quantity(), ref, r.remarks(), performedBy));

        if (r.serialNos() != null) {
            for (String s : r.serialNos()) {
                SerialNumber sn = serialRepo.findBySerialNoIgnoreCase(s.trim())
                        .orElseThrow(() -> new IllegalArgumentException("Serial not found: " + s));
                if (sn.getWarehouse() == null || !sn.getWarehouse().getId().equals(from.getId()))
                    throw new IllegalArgumentException("Serial " + s + " is not in the source warehouse");
                sn.setWarehouse(to);
                serialRepo.save(sn);
            }
        }
        return pair;
    }

    /** Core mutation: updates the stock row, blocks negatives, syncs the item total, writes the txn. */
    private StockTransaction applyDelta(Item item, Warehouse wh, TxnType type, int delta,
                                        String reference, String remarks, String performedBy) {
        Stock stock = stockRepo.findByItemIdAndWarehouseId(item.getId(), wh.getId())
                .orElseGet(() -> Stock.builder().item(item).warehouse(wh).quantity(0).build());
        int newQty = stock.getQuantity() + delta;
        if (newQty < 0)
            throw new IllegalArgumentException("Insufficient stock in " + wh.getWarehouseName()
                    + ": have " + stock.getQuantity() + ", need " + (-delta));
        stock.setQuantity(newQty);
        stockRepo.save(stock);

        item.setQuantity(stockRepo.totalForItem(item.getId()));   // keep legacy total in sync
        itemRepo.save(item);

        return txnRepo.save(StockTransaction.builder()
                .txnNo(nextTxnNo())
                .item(item).warehouse(wh)
                .txnType(type)
                .quantity(delta)
                .balanceAfter(newQty)
                .reference(reference)
                .remarks(remarks)
                .performedBy(performedBy)
                .build());
    }

    private String nextTxnNo() {
        long n = txnRepo.count() + 1;
        String no;
        do { no = String.format("STK-%05d", n++); } while (txnRepo.existsByTxnNo(no));
        return no;
    }

    /* ==================== Serial numbers ==================== */

    public List<SerialNumber> searchSerials(String q, Long itemId, String status) {
        if (q != null && !q.isBlank()) return serialRepo.search(q.trim());
        if (itemId != null) return serialRepo.findByItemIdOrderByCreatedAtDesc(itemId);
        if (status != null && !status.isBlank())
            return serialRepo.findByStatusOrderByCreatedAtDesc(SerialStatus.valueOf(status.trim().toUpperCase()));
        return serialRepo.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream().limit(100).toList();
    }

    public SerialNumber updateSerial(Long id, SerialNumber r) {
        SerialNumber sn = serialRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Serial not found: " + id));
        if (r.getImei() != null) sn.setImei(r.getImei());
        if (r.getStatus() != null) sn.setStatus(r.getStatus());
        if (r.getWarrantyStartDate() != null) sn.setWarrantyStartDate(r.getWarrantyStartDate());
        if (r.getWarrantyEndDate() != null) sn.setWarrantyEndDate(r.getWarrantyEndDate());
        if (r.getReference() != null) sn.setReference(r.getReference());
        return serialRepo.save(sn);
    }
}
