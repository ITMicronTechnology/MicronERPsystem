package com.micron.backend.service;

import com.micron.backend.dto.*;
import com.micron.backend.entity.*;
import com.micron.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Phase 8 — Stores. A dedicated store-keeper module on top of the Phase-2
 * inventory: KPI dashboard, serial-number + barcode generation for products
 * that arrive without serials, printable stickers and delivery advices, plus
 * internal stock requests and warehouse transfers with a pending state.
 * Stock itself is still only mutated through InventoryService.
 */
@Service
@RequiredArgsConstructor
public class StoreService {

    private final InventoryService inventory;              // reuse stock mutation
    private final ItemRepository itemRepo;
    private final WarehouseRepository warehouseRepo;
    private final StockRepository stockRepo;
    private final SerialNumberRepository serialRepo;
    private final StockTransactionRepository txnRepo;
    private final StockRequestRepository requestRepo;
    private final StockTransferRepository transferRepo;
    private final DeliveryAdviceRepository adviceRepo;
<<<<<<< HEAD
    private final MessageService messages;
    private final UserRepository userRepo;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

    /* ==================== BARCODE ==================== */

    /** Two digits from an id (00-99). Null -> 00. */
    private static String c2(Long id) { return String.format("%02d", id == null ? 0 : Math.floorMod(id, 100)); }

    /** Status -> 2 digits. Active=01, Inactive=02, otherwise a stable hash. */
    private static String statusCode(String status) {
        if (status == null) return "00";
        return switch (status.trim().toLowerCase()) {
            case "active" -> "01";
            case "inactive" -> "02";
            case "damaged" -> "03";
            case "returned" -> "04";
            default -> String.format("%02d", Math.floorMod(status.hashCode(), 100));
        };
    }

    /** The 10 attribute digits: category, brand, model(type), status, supplier. */
    private String attributeDigits(Item item) {
        Long catId = item.getCategoryRef() != null ? item.getCategoryRef().getId() : null;
        Long brandId = item.getBrandRef() != null ? item.getBrandRef().getId() : null;
        Long modelId = item.getTypeRef() != null ? item.getTypeRef().getId() : null;
        Long supId = item.getSupplier() != null ? item.getSupplier().getId() : null;
        return c2(catId) + c2(brandId) + c2(modelId) + statusCode(item.getStatus()) + c2(supId);
    }

    /** Build a unique 12-digit barcode: 10 attribute digits + a 2-digit unit sequence. */
    private String uniqueBarcode(Item item, long seqStart) {
        String prefix = attributeDigits(item);
        long seq = seqStart;
        for (int guard = 0; guard < 10000; guard++) {
            String code = prefix + String.format("%02d", Math.floorMod(seq, 100));
            if (!serialRepo.existsByBarcode(code)) return code;
            seq++;
        }
        // extreme fallback: append time-based tail
        return prefix + String.format("%02d", Math.floorMod(System.nanoTime(), 100));
    }

    /* ==================== SERIAL GENERATION ==================== */

    @Transactional
    public List<SerialNumber> generateSerials(SerialGenerateRequest r) {
        if (r.count() == null || r.count() < 1 || r.count() > 500)
            throw new IllegalArgumentException("Count must be between 1 and 500");
<<<<<<< HEAD
        Item item = resolveItem(r);
        if (r.stickerWidthMm() != null && r.stickerHeightMm() != null
                && r.stickerWidthMm() > 0 && r.stickerHeightMm() > 0) {
            item.setStickerSizeKey(r.stickerSizeKey());
            item.setStickerWidthMm(r.stickerWidthMm());
            item.setStickerHeightMm(r.stickerHeightMm());
            item = itemRepo.save(item);
        }
=======
        Item item = itemRepo.findById(r.itemId())
                .orElseThrow(() -> new IllegalArgumentException("Item not found: " + r.itemId()));
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        Warehouse wh = r.warehouseId() == null ? null : warehouseRepo.findById(r.warehouseId())
                .orElseThrow(() -> new IllegalArgumentException("Warehouse not found: " + r.warehouseId()));

        LocalDate wStart = r.warrantyStartDate() != null ? r.warrantyStartDate() : LocalDate.now();
        LocalDate wEnd = r.warrantyEndDate();
        if (wEnd == null && r.warrantyMonths() != null) wEnd = wStart.plusMonths(r.warrantyMonths());

<<<<<<< HEAD
        /* Serial = barcode = 2 characters each of category, brand, model, status
           and supplier, then the unit number (01, 02 ... 100 ...). Numbers
           continue from what this prefix already has, and skip any taken. */
        String prefix = serialPrefix(item);
        long seq = serialRepo.countBySerialNoStartingWith(prefix);
        List<SerialNumber> made = new ArrayList<>();
        for (int i = 0; i < r.count(); i++) {
            String code;
            do { seq++; code = prefix + String.format("%02d", seq); }
            while (serialRepo.existsBySerialNoIgnoreCase(code) || serialRepo.existsByBarcode(code));
            SerialNumber sn = SerialNumber.builder()
                    .serialNo(code)
                    .barcode(code)
=======
        long existing = serialRepo.countByItemId(item.getId());
        long globalBase = serialRepo.count();
        List<SerialNumber> made = new ArrayList<>();
        for (int i = 0; i < r.count(); i++) {
            String serialNo = nextSerialNo(globalBase + i + 1);
            String barcode = uniqueBarcode(item, existing + i);
            SerialNumber sn = SerialNumber.builder()
                    .serialNo(serialNo)
                    .barcode(barcode)
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                    .item(item).warehouse(wh)
                    .status(SerialStatus.IN_STOCK)
                    .warrantyStartDate(wStart).warrantyEndDate(wEnd)
                    .reference(r.reference())
                    .autoGenerated(true)
                    .build();
            made.add(serialRepo.save(sn));
        }
        return made;
    }

<<<<<<< HEAD
    /**
     * The item to serialise: by id when one was given, otherwise a NEW catalogue
     * item made from the typed name and details - the Serials page's Generate
     * section is for new products only and never reuses an existing record.
     */
    private Item resolveItem(SerialGenerateRequest r) {
        if (r.itemId() != null)
            return itemRepo.findById(r.itemId())
                    .orElseThrow(() -> new IllegalArgumentException("Item not found: " + r.itemId()));
        String name = r.itemName() == null ? "" : r.itemName().trim();
        if (name.isEmpty()) throw new IllegalArgumentException("Enter the product name");
        String category = blankToNull(r.category()), brand = blankToNull(r.brand());
        Item it = new Item();
        it.setName(name);
        it.setCategory(category);
        it.setBrand(brand);
        it.setModelNo(blankToNull(r.model()));
        it.setSourceName(blankToNull(r.supplier()));
        it.setItemCode(inventory.nextItemCode(category, brand));
        it.setQuantity(0);
        return itemRepo.save(it);
    }

    private static String blankToNull(String v) { return v == null || v.isBlank() ? null : v.trim(); }

    /** CC BB MM SS SU — the same 10-character prefix the Serials page previews. */
    static String serialPrefix(Item it) {
        String category = it.getCategoryRef() != null ? it.getCategoryRef().getCategoryName() : it.getCategory();
        String brand = it.getBrandRef() != null ? it.getBrandRef().getBrandName() : it.getBrand();
        String model = it.getTypeRef() != null ? it.getTypeRef().getTypeName() : it.getModelNo();
        String supplier = it.getSupplier() != null ? it.getSupplier().getSupplierName() : it.getSourceName();
        return two(category) + two(brand) + two(model) + two(it.getStatus()) + two(supplier);
    }

    private static String two(String v) {
        String s = v == null ? "" : v.replaceAll("[^A-Za-z0-9]", "").toUpperCase();
        if (s.length() > 2) s = s.substring(0, 2);
        while (s.length() < 2) s += "X";
        return s;
    }

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    private String nextSerialNo(long n) {
        String no;
        do { no = String.format("MSN-%06d", n++); } while (serialRepo.existsBySerialNoIgnoreCase(no));
        return no;
    }

    /** Backfill a barcode for an existing serial that doesn't have one. */
    @Transactional
    public SerialNumber ensureBarcode(Long serialId) {
        SerialNumber sn = serialRepo.findById(serialId)
                .orElseThrow(() -> new IllegalArgumentException("Serial not found: " + serialId));
        if (sn.getBarcode() == null || sn.getBarcode().isBlank())
            sn.setBarcode(uniqueBarcode(sn.getItem(), serialRepo.countByItemId(sn.getItem().getId())));
        return serialRepo.save(sn);
    }

    @Transactional
    public SerialNumber markStickerPrinted(Long serialId) {
        SerialNumber sn = serialRepo.findById(serialId)
                .orElseThrow(() -> new IllegalArgumentException("Serial not found: " + serialId));
        sn.setStickerPrinted(true);
        return serialRepo.save(sn);
    }

    public StickerData sticker(Long serialId) {
        SerialNumber sn = serialRepo.findById(serialId)
                .orElseThrow(() -> new IllegalArgumentException("Serial not found: " + serialId));
        return toSticker(sn);
    }

    private StickerData toSticker(SerialNumber sn) {
        Item it = sn.getItem();
        return new StickerData(
                sn.getId(), sn.getSerialNo(), sn.getBarcode(),
                it.getItemCode(), it.getName(),
                it.getCategoryRef() != null ? it.getCategoryRef().getCategoryName() : it.getCategory(),
                it.getBrandRef() != null ? it.getBrandRef().getBrandName() : it.getBrand(),
                it.getTypeRef() != null ? it.getTypeRef().getTypeName() : it.getModelNo(),
                it.getSupplier() != null ? it.getSupplier().getSupplierName() : null,
                it.getStatus(),
                sn.getWarrantyStartDate(), sn.getWarrantyEndDate(),
                sn.getWarehouse() != null ? sn.getWarehouse().getWarehouseName() : null);
    }

    /* ==================== DASHBOARD ==================== */

    public StoreDashboardResponse dashboard() {
        List<Item> items = itemRepo.findAll();
        List<Stock> stocks = stockRepo.findAll();

        long totalProducts = items.size();
        long totalQty = stocks.stream().mapToLong(Stock::getQuantity).sum();

        Map<Long, Integer> qtyByItem = new java.util.HashMap<>();
        for (Stock s : stocks) qtyByItem.merge(s.getItem().getId(), s.getQuantity(), Integer::sum);

        long lowStock = 0, outOfStock = 0;
        BigDecimal stockValue = BigDecimal.ZERO;
        for (Item it : items) {
            int q = qtyByItem.getOrDefault(it.getId(), 0);
            if (q == 0) outOfStock++;
            if (it.getReorderLevel() != null && q <= it.getReorderLevel()) lowStock++;
            if (it.getCostPrice() != null) stockValue = stockValue.add(it.getCostPrice().multiply(BigDecimal.valueOf(q)));
        }

        LocalDate today = LocalDate.now();
        long todayIn = 0, todayOut = 0;
        List<StockTransaction> all = txnRepo.findAll();
        for (StockTransaction t : all) {
            if (t.getCreatedAt() == null) continue;
            LocalDate d = t.getCreatedAt().toLocalDate();
            if (!d.equals(today)) continue;
            if (t.getTxnType() == TxnType.IN || t.getTxnType() == TxnType.OPENING || t.getTxnType() == TxnType.TRANSFER_IN)
                todayIn += Math.abs(t.getQuantity());
            else if (t.getTxnType() == TxnType.OUT || t.getTxnType() == TxnType.TRANSFER_OUT)
                todayOut += Math.abs(t.getQuantity());
        }

        /* movement graph — last 14 days */
        Map<LocalDate, long[]> byDay = new LinkedHashMap<>();
        for (int i = 13; i >= 0; i--) byDay.put(today.minusDays(i), new long[2]);
        for (StockTransaction t : all) {
            if (t.getCreatedAt() == null) continue;
            LocalDate d = t.getCreatedAt().toLocalDate();
            long[] slot = byDay.get(d);
            if (slot == null) continue;
            if (t.getTxnType() == TxnType.IN || t.getTxnType() == TxnType.OPENING || t.getTxnType() == TxnType.TRANSFER_IN)
                slot[0] += Math.abs(t.getQuantity());
            else if (t.getTxnType() == TxnType.OUT || t.getTxnType() == TxnType.TRANSFER_OUT)
                slot[1] += Math.abs(t.getQuantity());
        }
        List<StoreDashboardResponse.MovementPoint> graph = new ArrayList<>();
        byDay.forEach((d, v) -> graph.add(new StoreDashboardResponse.MovementPoint(d.toString(), v[0], v[1])));

        /* category chart */
        Map<String, Long> byCat = new LinkedHashMap<>();
        for (Stock s : stocks) {
            Item it = s.getItem();
            String cat = it.getCategoryRef() != null ? it.getCategoryRef().getCategoryName()
                    : (it.getCategory() != null ? it.getCategory() : "Uncategorized");
            byCat.merge(cat, (long) s.getQuantity(), Long::sum);
        }
        List<StoreDashboardResponse.CategorySlice> catChart = new ArrayList<>();
        byCat.forEach((c, q) -> catChart.add(new StoreDashboardResponse.CategorySlice(c, q)));

        return new StoreDashboardResponse(
                totalProducts, totalQty, lowStock, outOfStock, stockValue,
                todayIn, todayOut,
                requestRepo.countByStatus(RequestStatus.PENDING),
                transferRepo.countByStatus(TransferStatus.PENDING),
                txnRepo.findTop50ByOrderByCreatedAtDesc().stream().limit(10).toList(),
                graph, catChart);
    }

    /* ==================== STOCK REQUESTS ==================== */

    public List<StockRequest> requests() { return requestRepo.findAllByOrderByCreatedAtDesc(); }
    public StockRequest getRequest(Long id) {
        return requestRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Request not found: " + id));
    }

    @Transactional
    public StockRequest createRequest(StockRequestRequest r) {
<<<<<<< HEAD
        List<StockRequest> made = createRequests(r);
        return made.get(0);
    }

    /** One request per item line (the page can send several at once). */
    @Transactional
    public List<StockRequest> createRequests(StockRequestRequest r) {
        List<StockRequestRequest.Line> lines = requestLines(r);
        List<StockRequest> out = new ArrayList<>();
        for (StockRequestRequest.Line l : lines) {
            StockRequest sr = new StockRequest();
            sr.setRequestNo(QuotationService.nextNo(requestRepo::existsByRequestNo, "REQ", requestRepo.count()));
            applyRequest(sr, r, l);
            out.add(requestRepo.save(sr));
        }
        return out;
    }

    private static List<StockRequestRequest.Line> requestLines(StockRequestRequest r) {
        List<StockRequestRequest.Line> lines = r.items() != null
                ? r.items().stream().filter(l -> l != null && l.itemId() != null).toList()
                : List.of();
        if (lines.isEmpty()) {
            if (r.itemId() == null) throw new IllegalArgumentException("Add at least one item");
            lines = List.of(new StockRequestRequest.Line(r.itemId(), r.warehouseId(), r.quantity(), r.remarks()));
        }
        return lines;
=======
        StockRequest sr = new StockRequest();
        sr.setRequestNo(QuotationService.nextNo(requestRepo::existsByRequestNo, "REQ", requestRepo.count()));
        applyRequest(sr, r);
        return requestRepo.save(sr);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    }
    @Transactional
    public StockRequest updateRequest(Long id, StockRequestRequest r) {
        StockRequest sr = getRequest(id);
        if (sr.getStatus() != RequestStatus.PENDING) throw new IllegalArgumentException("Only pending requests can be edited");
<<<<<<< HEAD
        List<StockRequestRequest.Line> lines = requestLines(r);
        applyRequest(sr, r, lines.get(0));
        StockRequest saved = requestRepo.save(sr);
        // Extra lines added while editing become their own requests.
        for (int i = 1; i < lines.size(); i++) {
            StockRequest extra = new StockRequest();
            extra.setRequestNo(QuotationService.nextNo(requestRepo::existsByRequestNo, "REQ", requestRepo.count()));
            applyRequest(extra, r, lines.get(i));
            requestRepo.save(extra);
        }
        return saved;
    }
    private void applyRequest(StockRequest sr, StockRequestRequest r, StockRequestRequest.Line l) {
        sr.setRequestedBy(r.requestedBy());
        sr.setDepartment(r.department());
        sr.setItem(itemRepo.findById(l.itemId()).orElseThrow(() -> new IllegalArgumentException("Item not found: " + l.itemId())));
        sr.setWarehouse(l.warehouseId() == null ? null : warehouseRepo.findById(l.warehouseId()).orElseThrow(() -> new IllegalArgumentException("Warehouse not found")));
        if (l.quantity() == null || l.quantity() < 1) throw new IllegalArgumentException("Quantity must be positive");
        sr.setQuantity(l.quantity());
        sr.setNeededDate(r.neededDate());
        sr.setRemarks(l.remarks() != null && !l.remarks().isBlank() ? l.remarks() : r.remarks());
=======
        applyRequest(sr, r);
        return requestRepo.save(sr);
    }
    private void applyRequest(StockRequest sr, StockRequestRequest r) {
        sr.setRequestedBy(r.requestedBy());
        sr.setDepartment(r.department());
        sr.setItem(itemRepo.findById(r.itemId()).orElseThrow(() -> new IllegalArgumentException("Item not found: " + r.itemId())));
        sr.setWarehouse(r.warehouseId() == null ? null : warehouseRepo.findById(r.warehouseId()).orElseThrow(() -> new IllegalArgumentException("Warehouse not found")));
        if (r.quantity() == null || r.quantity() < 1) throw new IllegalArgumentException("Quantity must be positive");
        sr.setQuantity(r.quantity());
        sr.setNeededDate(r.neededDate());
        sr.setRemarks(r.remarks());
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    }
    @Transactional
    public StockRequest decideRequest(Long id, String action, String by) {
        StockRequest sr = getRequest(id);
        switch (action.trim().toUpperCase()) {
            case "APPROVE" -> sr.setStatus(RequestStatus.APPROVED);
            case "REJECT" -> sr.setStatus(RequestStatus.REJECTED);
            case "CANCEL" -> sr.setStatus(RequestStatus.CANCELLED);
            case "ISSUE" -> {
                if (sr.getWarehouse() == null) throw new IllegalArgumentException("Set a warehouse before issuing");
                inventory.record(new StockTxnRequest(sr.getItem().getId(), sr.getWarehouse().getId(),
                        "OUT", sr.getQuantity(), sr.getRequestNo(), "Issued from request", null, null, null), by);
                sr.setStatus(RequestStatus.ISSUED);
            }
            default -> throw new IllegalArgumentException("Unknown action: " + action);
        }
        sr.setDecidedBy(by);
        sr.setDecidedAt(LocalDateTime.now());
<<<<<<< HEAD
        StockRequest saved = requestRepo.save(sr);
        if (saved.getRequestedBy() != null)
            userRepo.findByUsername(saved.getRequestedBy()).map(com.micron.backend.entity.User::getEmployee).ifPresent(emp ->
                    messages.notifyEmployee(emp, "STORE", saved.getRequestNo(),
                            "Stock request " + saved.getRequestNo() + " " + saved.getStatus().name().toLowerCase(),
                            MessageService.lines(
                                    "Item", saved.getItem() != null ? saved.getItem().getName() : null,
                                    "Quantity", saved.getQuantity(),
                                    "Warehouse", saved.getWarehouse() != null ? saved.getWarehouse().getWarehouseName() : null,
                                    "Status", saved.getStatus(),
                                    "By", by),
                            "portal:stock-requests"));
        return saved;
=======
        return requestRepo.save(sr);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    }
    @Transactional
    public void deleteRequest(Long id) { requestRepo.delete(getRequest(id)); }

    /* ==================== EMPLOYEE SELF-SERVICE (stock requests) ====================
       Called only from EmployeeStoreController (/api/employee/requests), which is open
       to any authenticated user. Unlike the store-keeper methods above, every method
       here takes the caller's username and enforces ownership + PENDING-only edits —
       the request body's requestedBy is never trusted for who "owns" a row. */

    public List<StockRequest> myRequests(String username) {
        return requestRepo.findByRequestedByOrderByCreatedAtDesc(username);
    }

    @Transactional
    public StockRequest createOwnRequest(StockRequestRequest r, String username) {
        StockRequest sr = new StockRequest();
        sr.setRequestNo(QuotationService.nextNo(requestRepo::existsByRequestNo, "REQ", requestRepo.count()));
<<<<<<< HEAD
        applyRequest(sr, r, requestLines(r).get(0));
=======
        applyRequest(sr, r);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        sr.setRequestedBy(username); // server-assigned — ignore whatever the client sent
        return requestRepo.save(sr);
    }

    @Transactional
    public StockRequest updateOwnRequest(Long id, StockRequestRequest r, String username) {
        StockRequest sr = getRequest(id);
        if (!username.equals(sr.getRequestedBy())) throw new IllegalArgumentException("Not your request");
        if (sr.getStatus() != RequestStatus.PENDING) throw new IllegalArgumentException("Only pending requests can be edited");
<<<<<<< HEAD
        applyRequest(sr, r, requestLines(r).get(0));
=======
        applyRequest(sr, r);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        sr.setRequestedBy(username);
        return requestRepo.save(sr);
    }

    @Transactional
    public StockRequest cancelOwnRequest(Long id, String username) {
        StockRequest sr = getRequest(id);
        if (!username.equals(sr.getRequestedBy())) throw new IllegalArgumentException("Not your request");
        if (sr.getStatus() != RequestStatus.PENDING) throw new IllegalArgumentException("Only pending requests can be cancelled");
        sr.setStatus(RequestStatus.CANCELLED);
        sr.setDecidedBy(username);
        sr.setDecidedAt(LocalDateTime.now());
        return requestRepo.save(sr);
    }

    /** Read-only item list for the employee request form — /api/inv/** is locked to
     *  inventory/admin roles, so employees need this separate, harmless, list-only view. */
    public List<Item> employeeItems() { return itemRepo.findAll(); }

    /** Read-only warehouse list for the employee request form (same reasoning as above). */
    public List<Warehouse> employeeWarehouses() { return warehouseRepo.findAll(); }

    /* ==================== TRANSFERS ==================== */

    public List<StockTransfer> transfers() { return transferRepo.findAllByOrderByCreatedAtDesc(); }
    public StockTransfer getTransfer(Long id) {
        return transferRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Transfer not found: " + id));
    }
    @Transactional
    public StockTransfer createTransfer(StockTransferRequest r) {
<<<<<<< HEAD
        return createTransfers(r).get(0);
    }

    /**
     * One pending transfer order per item line, same route. Every line is
     * checked against what the source warehouse can still give: stock on hand
     * minus what other pending transfers out of it have already claimed.
     */
    @Transactional
    public List<StockTransfer> createTransfers(StockTransferRequest r) {
        if (r.fromWarehouseId() == null || r.toWarehouseId() == null)
            throw new IllegalArgumentException("Choose the source and destination warehouse");
        if (r.fromWarehouseId().equals(r.toWarehouseId()))
            throw new IllegalArgumentException("Source and destination must differ");
        Warehouse from = warehouseRepo.findById(r.fromWarehouseId()).orElseThrow(() -> new IllegalArgumentException("Source warehouse not found"));
        Warehouse to = warehouseRepo.findById(r.toWarehouseId()).orElseThrow(() -> new IllegalArgumentException("Destination warehouse not found"));

        List<StockTransferRequest.Line> lines = r.items() != null
                ? r.items().stream().filter(l -> l != null && l.itemId() != null).toList()
                : List.of();
        if (lines.isEmpty()) {
            if (r.itemId() == null) throw new IllegalArgumentException("Add at least one item");
            lines = List.of(new StockTransferRequest.Line(r.itemId(), r.quantity(), r.remarks()));
        }

        // The same item on two lines counts once against the warehouse.
        Map<Long, Integer> wanted = new LinkedHashMap<>();
        for (StockTransferRequest.Line l : lines) {
            if (l.quantity() == null || l.quantity() < 1) throw new IllegalArgumentException("Every item needs a quantity of at least 1");
            wanted.merge(l.itemId(), l.quantity(), Integer::sum);
        }
        for (Map.Entry<Long, Integer> e : wanted.entrySet()) {
            Item item = itemRepo.findById(e.getKey()).orElseThrow(() -> new IllegalArgumentException("Item not found: " + e.getKey()));
            int available = availableToTransfer(item.getId(), from.getId(), null);
            if (e.getValue() > available)
                throw new IllegalArgumentException(item.getName() + ": only " + available + " available in "
                        + from.getWarehouseName() + " (asked for " + e.getValue() + ")");
        }

        List<StockTransfer> out = new ArrayList<>();
        for (StockTransferRequest.Line l : lines) {
            StockTransfer t = new StockTransfer();
            t.setTransferNo(QuotationService.nextNo(transferRepo::existsByTransferNo, "TRF", transferRepo.count()));
            t.setItem(itemRepo.findById(l.itemId()).orElseThrow(() -> new IllegalArgumentException("Item not found")));
            t.setFromWarehouse(from);
            t.setToWarehouse(to);
            t.setQuantity(l.quantity());
            t.setRequestedBy(r.requestedBy());
            t.setRemarks(l.remarks() != null && !l.remarks().isBlank() ? l.remarks() : r.remarks());
            out.add(transferRepo.save(t));
        }
        return out;
    }

    /** itemId -> quantity the warehouse can still transfer, for every item it holds. */
    public Map<Long, Integer> transferAvailable(Long warehouseId) {
        Map<Long, Integer> out = new LinkedHashMap<>();
        for (Stock s : stockRepo.findAll()) {
            if (s.getWarehouse() == null || !s.getWarehouse().getId().equals(warehouseId) || s.getItem() == null) continue;
            int left = availableToTransfer(s.getItem().getId(), warehouseId, null);
            if (left > 0) out.put(s.getItem().getId(), left);
        }
        return out;
    }

    /** On hand in the warehouse, minus quantities other pending transfers out of it already claim. */
    public int availableToTransfer(Long itemId, Long warehouseId, Long ignoreTransferId) {
        int onHand = stockRepo.findByItemIdAndWarehouseId(itemId, warehouseId)
                .map(s -> s.getQuantity() == null ? 0 : s.getQuantity()).orElse(0);
        int reserved = transferRepo.findAll().stream()
                .filter(t -> t.getStatus() == TransferStatus.PENDING)
                .filter(t -> ignoreTransferId == null || !t.getId().equals(ignoreTransferId))
                .filter(t -> t.getItem() != null && t.getItem().getId().equals(itemId))
                .filter(t -> t.getFromWarehouse() != null && t.getFromWarehouse().getId().equals(warehouseId))
                .mapToInt(t -> t.getQuantity() == null ? 0 : t.getQuantity())
                .sum();
        return Math.max(0, onHand - reserved);
=======
        if (r.quantity() == null || r.quantity() < 1) throw new IllegalArgumentException("Quantity must be positive");
        if (r.fromWarehouseId() == null || r.fromWarehouseId().equals(r.toWarehouseId()))
            throw new IllegalArgumentException("Source and destination must differ");
        StockTransfer t = new StockTransfer();
        t.setTransferNo(QuotationService.nextNo(transferRepo::existsByTransferNo, "TRF", transferRepo.count()));
        t.setItem(itemRepo.findById(r.itemId()).orElseThrow(() -> new IllegalArgumentException("Item not found")));
        t.setFromWarehouse(warehouseRepo.findById(r.fromWarehouseId()).orElseThrow(() -> new IllegalArgumentException("Source warehouse not found")));
        t.setToWarehouse(warehouseRepo.findById(r.toWarehouseId()).orElseThrow(() -> new IllegalArgumentException("Destination warehouse not found")));
        t.setQuantity(r.quantity());
        t.setRequestedBy(r.requestedBy());
        t.setRemarks(r.remarks());
        return transferRepo.save(t);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    }
    @Transactional
    public StockTransfer completeTransfer(Long id, String by) {
        StockTransfer t = getTransfer(id);
        if (t.getStatus() != TransferStatus.PENDING) throw new IllegalArgumentException("Transfer is not pending");
<<<<<<< HEAD
        int onHand = stockRepo.findByItemIdAndWarehouseId(t.getItem().getId(), t.getFromWarehouse().getId())
                .map(s -> s.getQuantity() == null ? 0 : s.getQuantity()).orElse(0);
        if (t.getQuantity() > onHand)
            throw new IllegalArgumentException(t.getItem().getName() + ": only " + onHand + " left in "
                    + t.getFromWarehouse().getWarehouseName() + " — the transfer asks for " + t.getQuantity());
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        inventory.transfer(new TransferRequest(t.getItem().getId(), t.getFromWarehouse().getId(),
                t.getToWarehouse().getId(), t.getQuantity(), t.getRemarks(), null), by);
        t.setStatus(TransferStatus.COMPLETED);
        t.setCompletedBy(by);
        t.setCompletedAt(LocalDateTime.now());
        return transferRepo.save(t);
    }
    @Transactional
    public StockTransfer cancelTransfer(Long id) {
        StockTransfer t = getTransfer(id);
        if (t.getStatus() == TransferStatus.COMPLETED) throw new IllegalArgumentException("Completed transfers cannot be cancelled");
        t.setStatus(TransferStatus.CANCELLED);
        return transferRepo.save(t);
    }
    @Transactional
    public void deleteTransfer(Long id) { transferRepo.delete(getTransfer(id)); }

<<<<<<< HEAD
    /* ==================== DELIVERY ADVICE ====================
       lines is a LAZY @OneToMany (JPA's default for collections). Every method
       below either JOIN FETCHes lines while the session is open, or avoids
       touching lines at all — and converts to DeliveryAdviceDto before
       returning, so the entity (and its lazy proxy) never reaches Jackson. */

    @Transactional(readOnly = true)
    public List<DeliveryAdviceDto> advices() {
        return adviceRepo.findAllWithLinesOrderByCreatedAtDesc()
                .stream().map(DeliveryAdviceDto::of).toList();
    }

    @Transactional(readOnly = true)
    public DeliveryAdviceDto getAdvice(Long id) {
        DeliveryAdvice a = adviceRepo.findByIdWithLines(id)
                .orElseThrow(() -> new IllegalArgumentException("Advice not found: " + id));
        return DeliveryAdviceDto.of(a);
    }

    @Transactional
    public DeliveryAdviceDto createAdvice(DeliveryAdviceRequest r, String by) {
        DeliveryAdvice a = new DeliveryAdvice();
        a.setAdviceNo(QuotationService.nextNo(adviceRepo::existsByAdviceNo, "DA", adviceRepo.count()));
        applyAdvice(a, r, by);
        DeliveryAdvice saved = adviceRepo.save(a);
        int units = saved.getLines() == null ? 0 : saved.getLines().stream().mapToInt(l -> l.getQuantity() == null ? 0 : l.getQuantity()).sum();
        messages.notifyAccounts(saved.getAdviceNo(),
                "Delivery advice " + saved.getAdviceNo() + " — " + (saved.getCustomerName() != null ? saved.getCustomerName() : ""),
                MessageService.lines(
                        "Advice no", saved.getAdviceNo(),
                        "Customer", saved.getCustomerName(),
                        "Delivery date", saved.getDeliveryDate(),
                        "Reference", saved.getReference(),
                        "Items", saved.getLines() == null ? null : saved.getLines().size() + " line(s), " + units + " unit(s)",
                        "Status", saved.getStatus(),
                        "Prepared by", by));
        return DeliveryAdviceDto.of(saved);
    }

    @Transactional
    public DeliveryAdviceDto updateAdvice(Long id, DeliveryAdviceRequest r, String by) {
        DeliveryAdvice a = adviceRepo.findByIdWithLines(id)
                .orElseThrow(() -> new IllegalArgumentException("Advice not found: " + id));
        a.getLines().clear();
        applyAdvice(a, r, by);
        return DeliveryAdviceDto.of(adviceRepo.save(a));
    }

=======
    /* ==================== DELIVERY ADVICE ==================== */

    public List<DeliveryAdvice> advices() { return adviceRepo.findAllByOrderByCreatedAtDesc(); }
    public DeliveryAdvice getAdvice(Long id) {
        return adviceRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Advice not found: " + id));
    }
    @Transactional
    public DeliveryAdvice createAdvice(DeliveryAdviceRequest r, String by) {
        DeliveryAdvice a = new DeliveryAdvice();
        a.setAdviceNo(QuotationService.nextNo(adviceRepo::existsByAdviceNo, "DA", adviceRepo.count()));
        applyAdvice(a, r, by);
        return adviceRepo.save(a);
    }
    @Transactional
    public DeliveryAdvice updateAdvice(Long id, DeliveryAdviceRequest r, String by) {
        DeliveryAdvice a = getAdvice(id);
        a.getLines().clear();
        applyAdvice(a, r, by);
        return adviceRepo.save(a);
    }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    private void applyAdvice(DeliveryAdvice a, DeliveryAdviceRequest r, String by) {
        a.setDeliveryDate(r.deliveryDate());
        a.setCustomerName(r.customerName());
        a.setAddress(r.address());
        a.setContactNo(r.contactNo());
        a.setReference(r.reference());
        a.setVehicleNo(r.vehicleNo());
        a.setDriverName(r.driverName());
        a.setPreparedBy(r.preparedBy() != null ? r.preparedBy() : by);
        a.setWarehouse(r.warehouseId() == null ? null : warehouseRepo.findById(r.warehouseId()).orElse(null));
        a.setRemarks(r.remarks());
        if (r.status() != null && !r.status().isBlank())
            a.setStatus(DeliveryStatus.valueOf(r.status().trim().toUpperCase()));
        if (r.lines() != null) {
<<<<<<< HEAD
            for (DeliveryAdviceLineRequest l : r.lines()) {
=======
            for (DeliveryAdviceRequest.Line l : r.lines()) {
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                if (l.description() == null || l.description().isBlank()) continue;
                a.getLines().add(DeliveryAdviceLine.builder()
                        .itemCode(l.itemCode()).description(l.description()).serialNo(l.serialNo())
                        .quantity(l.quantity() == null ? 1 : l.quantity()).warranty(l.warranty()).remarks(l.remarks())
                        .build());
            }
        }
    }
<<<<<<< HEAD

    @Transactional
    public void deleteAdvice(Long id) {
        DeliveryAdvice a = adviceRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Advice not found: " + id));
        adviceRepo.delete(a);
    }
=======
    @Transactional
    public void deleteAdvice(Long id) { adviceRepo.delete(getAdvice(id)); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}