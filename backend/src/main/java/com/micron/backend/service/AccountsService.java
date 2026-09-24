package com.micron.backend.service;

import com.micron.backend.dto.AccountsStockRow;
import com.micron.backend.entity.Item;
import com.micron.backend.entity.Stock;
import com.micron.backend.entity.StockTransaction;
import com.micron.backend.repository.StockRepository;
import com.micron.backend.repository.StockTransactionRepository;
import com.micron.backend.repository.WarehouseRepository;
import com.micron.backend.entity.Warehouse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/**
 * The Accounts section.
 *
 * Accounts needs to see what stock the company holds and what it is worth, and
 * to pull that out as CSV — nothing more. Everything here is read-only; stock
 * is only ever changed by the Store module through stock transactions.
 *
 * Filtering mirrors the screen: by item (free-text search), by store, by date
 * (the item's created date) and by quantity range.
 */
@Service
@RequiredArgsConstructor
public class AccountsService {

    private final StockRepository stockRepo;
    private final StockTransactionRepository txnRepo;
    private final WarehouseRepository warehouseRepo;

    /**
     * @param q         free text over item code, name, brand, category, model, serial
     * @param whId      limit to one store, or null for all
     * @param from,to   the item's created date falls inside this range (inclusive)
     * @param minQty    quantity at or above this
     * @param maxQty    quantity at or below this
     * @param lowOnly   only rows at or below the reorder level
     */
    public List<AccountsStockRow> stock(String q, Long whId, String from, String to,
                                        Integer minQty, Integer maxQty, Boolean lowOnly) {
        String needle = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        LocalDate fromDate = parseDate(from);
        LocalDate toDate = parseDate(to);

        return stockRepo.findAll().stream()
                .filter(s -> s.getItem() != null)
                .filter(s -> whId == null
                        || (s.getWarehouse() != null && whId.equals(s.getWarehouse().getId())))
                .filter(s -> needle.isEmpty() || matches(s.getItem(), needle))
                .filter(s -> minQty == null || qty(s) >= minQty)
                .filter(s -> maxQty == null || qty(s) <= maxQty)
                .filter(s -> inDateRange(s.getItem(), fromDate, toDate))
                .map(this::toRow)
                .filter(r -> !Boolean.TRUE.equals(lowOnly) || r.lowStock())
                .sorted(Comparator.comparing(AccountsStockRow::itemName,
                        Comparator.nullsLast(String::compareToIgnoreCase)))
                .toList();
    }

    /** Movement history for one item, newest first — shown inside the details pop-up. */
    public List<StockTransaction> itemHistory(Long itemId, int limit) {
        int n = limit <= 0 ? 25 : Math.min(limit, 200);
        return txnRepo.findAll().stream()
                .filter(t -> t.getItem() != null && itemId.equals(t.getItem().getId()))
                .sorted(Comparator.comparing(StockTransaction::getId).reversed())
                .limit(n)
                .toList();
    }

    /**
     * The whole movement log, newest first — the Stock History tab.
     *
     * Same filter vocabulary as the stock list so the two tabs feel like one
     * page: free text over the item, one store, a transaction type, and a date
     * range. Here the date range is the MOVEMENT's date, not the item's
     * created date — on this tab the question is "what moved in August", not
     * "which items were added in August".
     *
     * @param type IN, OUT, ADJUSTMENT, TRANSFER (both directions) or null/ALL
     */
    public List<StockTransaction> history(String q, Long whId, String type,
                                          String from, String to, int limit) {
        String needle = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        LocalDate fromDate = parseDate(from);
        LocalDate toDate = parseDate(to);
        String kind = type == null ? "" : type.trim().toUpperCase(Locale.ROOT);
        int n = limit <= 0 ? 500 : Math.min(limit, 2000);

        return txnRepo.findAll().stream()
                .filter(t -> whId == null
                        || (t.getWarehouse() != null && whId.equals(t.getWarehouse().getId())))
                .filter(t -> needle.isEmpty() || matchesTxn(t, needle))
                .filter(t -> matchesType(t, kind))
                .filter(t -> txnInDateRange(t, fromDate, toDate))
                .sorted(Comparator.comparing(StockTransaction::getId).reversed())
                .limit(n)
                .toList();
    }

    /** The stores, for the filter dropdown. */
    public List<Warehouse> warehouses() { return warehouseRepo.findAll(); }

    /* ==================== helpers ==================== */

    private boolean matches(Item i, String needle) {
        return List.of(
                nz(i.getItemCode()), nz(i.getName()), nz(i.getBrand()),
                nz(i.getCategory()), nz(i.getModelNo()), nz(i.getSerial()),
                nz(i.getProductType()), nz(i.getOfficeSerialNo())
        ).stream().anyMatch(v -> v.toLowerCase(Locale.ROOT).contains(needle));
    }

    /** Free text over the moved item plus the transaction's own fields. */
    private boolean matchesTxn(StockTransaction t, String needle) {
        if (t.getItem() != null && matches(t.getItem(), needle)) return true;
        return List.of(
                nz(t.getTxnNo()), nz(t.getReference()), nz(t.getRemarks()), nz(t.getPerformedBy()),
                t.getWarehouse() == null ? "" : nz(t.getWarehouse().getWarehouseName())
        ).stream().anyMatch(v -> v.toLowerCase(Locale.ROOT).contains(needle));
    }

    /** TRANSFER covers both directions; blank or ALL matches everything. */
    private boolean matchesType(StockTransaction t, String kind) {
        if (kind.isEmpty() || "ALL".equals(kind)) return true;
        if (t.getTxnType() == null) return false;
        String actual = t.getTxnType().name();
        return "TRANSFER".equals(kind) ? actual.startsWith("TRANSFER") : actual.equals(kind);
    }

    private boolean txnInDateRange(StockTransaction t, LocalDate from, LocalDate to) {
        if (from == null && to == null) return true;
        if (t.getCreatedAt() == null) return false;
        LocalDate d = t.getCreatedAt().toLocalDate();
        if (from != null && d.isBefore(from)) return false;
        return to == null || !d.isAfter(to);
    }

    private boolean inDateRange(Item i, LocalDate from, LocalDate to) {
        if (from == null && to == null) return true;
        if (i.getCreatedAt() == null) return false;
        LocalDate d = i.getCreatedAt().toLocalDate();
        if (from != null && d.isBefore(from)) return false;
        return to == null || !d.isAfter(to);
    }

    private AccountsStockRow toRow(Stock s) {
        Item i = s.getItem();
        int quantity = qty(s);
        Integer reorder = i.getReorderLevel();
        BigDecimal cost = i.getCostPrice() == null ? BigDecimal.ZERO : i.getCostPrice();

        return new AccountsStockRow(
                s.getId(),
                i.getId(),
                i.getItemCode(),
                i.getName(),
                i.getBrand(),
                i.getCategory(),
                i.getProductType(),
                i.getModelNo(),
                i.getSerial(),
                i.getDescription(),
                s.getWarehouse() != null ? s.getWarehouse().getId() : null,
                s.getWarehouse() != null ? s.getWarehouse().getWarehouseName() : null,
                quantity,
                reorder,
                reorder != null && quantity <= reorder,
                i.getCostPrice(),
                i.getSellingPrice(),
                cost.multiply(BigDecimal.valueOf(quantity)),
                i.getSupplier() != null ? i.getSupplier().getSupplierName() : null,
                s.getUpdatedAt() == null ? null : s.getUpdatedAt().toString(),
                i.getCreatedAt() == null ? null : i.getCreatedAt().toString());
    }

    private static int qty(Stock s) { return s.getQuantity() == null ? 0 : s.getQuantity(); }

    private static LocalDate parseDate(String v) {
        if (v == null || v.isBlank()) return null;
        try { return LocalDate.parse(v.trim()); }
        catch (RuntimeException e) { throw new IllegalArgumentException("Invalid date: " + v); }
    }

    private static String nz(String v) { return v == null ? "" : v; }
}
