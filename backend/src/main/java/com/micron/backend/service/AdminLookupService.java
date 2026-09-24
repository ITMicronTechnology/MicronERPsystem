package com.micron.backend.service;

import com.micron.backend.dto.CustomerAnalyticsResponse;
import com.micron.backend.dto.CustomerAnalyticsResponse.CustomerCount;
import com.micron.backend.dto.CustomerAnalyticsResponse.ProductCount;
import com.micron.backend.dto.SerialSuggestion;
import com.micron.backend.entity.*;
import com.micron.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Two things the admin screens need that no other service owns:
 *
 *  1. Serial suggestions for the job form — type part of a serial the store has
 *     issued out and the product details come back ready to auto-fill.
 *  2. Customer analytics — month products, fast/slow movers, top customers and
 *     the high/low interaction split.
 */
@Service
@RequiredArgsConstructor
public class AdminLookupService {

    private final SerialNumberRepository serialRepo;
    private final ItemRepository itemRepo;
    private final ClientRepository clientRepo;
    private final CustomerOrderRepository orderRepo;
    private final CustomerInvoiceRepository invoiceRepo;
    private final ProductReturnRepository returnRepo;
    private final CustomerCommunicationRepository commRepo;

    /* ==================== serial suggestions ==================== */

    /**
     * Serials to offer as the officer types. Units the store has issued out
     * (OUT / SOLD / IN_SERVICE / RETURNED) come first, because a job is almost
     * always raised against something already delivered — but in-stock units
     * are still offered rather than hidden, so a serial is never un-findable.
     */
    public List<SerialSuggestion> serials(String q, int limit) {
        String needle = q == null ? "" : q.trim();
        int n = limit <= 0 ? 15 : Math.min(limit, 50);

        List<SerialNumber> found = needle.isEmpty()
                ? serialRepo.findAll()
                : serialRepo.search(needle);

        return found.stream()
                .sorted(Comparator
                        .comparing((SerialNumber s) -> outOfStore(s.getStatus()) ? 0 : 1)
                        .thenComparing(SerialNumber::getSerialNo,
                                Comparator.nullsLast(String::compareToIgnoreCase)))
                .limit(n)
                .map(this::toSuggestion)
                .toList();
    }

    private static boolean outOfStore(SerialStatus s) {
        return s == SerialStatus.OUT || s == SerialStatus.SOLD
                || s == SerialStatus.IN_SERVICE || s == SerialStatus.RETURNED;
    }

    private SerialSuggestion toSuggestion(SerialNumber s) {
        Item i = s.getItem();
        return new SerialSuggestion(
                s.getSerialNo(),
                i != null ? i.getId() : null,
                i != null ? i.getItemCode() : null,
                i != null ? i.getName() : null,
                i != null ? i.getBrand() : null,
                i != null ? i.getCategory() : null,
                i != null ? i.getProductType() : null,
                i != null ? i.getModelNo() : null,
                i != null ? i.getInvoice() : null,
                s.getWarehouse() != null ? s.getWarehouse().getWarehouseName() : null,
                s.getStatus() != null ? s.getStatus().name() : null,
                s.getWarrantyEndDate() != null ? s.getWarrantyEndDate().toString() : null,
                s.getReference());
    }

    /** Items by code/name, for the same auto-fill when a unit has no serial. */
    public List<SerialSuggestion> items(String q, int limit) {
        String needle = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        int n = limit <= 0 ? 15 : Math.min(limit, 50);
        return itemRepo.findAll().stream()
                .filter(i -> needle.isEmpty()
                        || nz(i.getItemCode()).toLowerCase(Locale.ROOT).contains(needle)
                        || nz(i.getName()).toLowerCase(Locale.ROOT).contains(needle)
                        || nz(i.getSerial()).toLowerCase(Locale.ROOT).contains(needle))
                .limit(n)
                .map(i -> new SerialSuggestion(
                        i.getSerial(), i.getId(), i.getItemCode(), i.getName(), i.getBrand(),
                        i.getCategory(), i.getProductType(), i.getModelNo(), i.getInvoice(),
                        null, null, null, null))
                .toList();
    }

    /* ==================== customer analytics ==================== */

    /** @param month yyyy-MM, or null for the current month. */
    public CustomerAnalyticsResponse customerAnalytics(String month) {
        YearMonth ym = parseMonth(month);
        LocalDate start = ym.atDay(1), end = ym.atEndOfMonth();

        List<CustomerOrder> ordersInMonth = orderRepo.findAll().stream()
                .filter(o -> inRange(o.getOrderDate(), start, end))
                .toList();

        /* ---- products ordered in the month ---- */
        Map<String, long[]> byProduct = new LinkedHashMap<>();   // [orders, units]
        for (CustomerOrder o : ordersInMonth) {
            for (CustomerOrderLine l : o.getLines()) {
                String name = nz(l.getProductName()).isBlank() ? "(unnamed)" : l.getProductName().trim();
                long[] agg = byProduct.computeIfAbsent(name, k -> new long[2]);
                agg[0] += 1;
                agg[1] += l.getQuantity() == null ? 0 : l.getQuantity();
            }
        }
        List<ProductCount> monthProducts = byProduct.entrySet().stream()
                .map(e -> new ProductCount(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .sorted(Comparator.comparingLong(ProductCount::units).reversed())
                .toList();

        List<ProductCount> fastMoving = monthProducts.stream().limit(5).toList();
        List<ProductCount> lowestMoving = monthProducts.stream()
                .sorted(Comparator.comparingLong(ProductCount::units))
                .limit(5).toList();

        /* ---- customers: orders in the month, interactions all-time ---- */
        List<CustomerCount> perCustomer = new ArrayList<>();
        for (Client c : clientRepo.findAll()) {
            long orders = ordersInMonth.stream()
                    .filter(o -> o.getClient() != null && c.getId().equals(o.getClient().getId()))
                    .count();
            long units = ordersInMonth.stream()
                    .filter(o -> o.getClient() != null && c.getId().equals(o.getClient().getId()))
                    .flatMap(o -> o.getLines().stream())
                    .mapToLong(l -> l.getQuantity() == null ? 0 : l.getQuantity())
                    .sum();

            long interactions = orderRepo.findAll().stream()
                    .filter(o -> o.getClient() != null && c.getId().equals(o.getClient().getId())).count()
                    + invoiceRepo.findAll().stream()
                    .filter(x -> x.getClient() != null && c.getId().equals(x.getClient().getId())).count()
                    + returnRepo.findAll().stream()
                    .filter(x -> x.getClient() != null && c.getId().equals(x.getClient().getId())).count()
                    + commRepo.findAll().stream()
                    .filter(x -> x.getClient() != null && c.getId().equals(x.getClient().getId())).count();

            perCustomer.add(new CustomerCount(
                    c.getId(), c.getCustomerName(), c.getCompany(), orders, units, interactions,
                    c.getLastOrderDate() == null ? null : c.getLastOrderDate().toString()));
        }

        List<CustomerCount> topCustomers = perCustomer.stream()
                .filter(x -> x.orders() > 0)
                .sorted(Comparator.comparingLong(CustomerCount::orders).reversed()
                        .thenComparing(Comparator.comparingLong(CustomerCount::units).reversed()))
                .limit(10).toList();

        /* High vs low interaction: above/at-or-below the average, so the split
           stays meaningful whatever the overall volume is. */
        double avg = perCustomer.stream().mapToLong(CustomerCount::interactions).average().orElse(0);
        List<CustomerCount> high = perCustomer.stream()
                .filter(x -> x.interactions() > avg && x.interactions() > 0)
                .sorted(Comparator.comparingLong(CustomerCount::interactions).reversed())
                .limit(10).toList();
        List<CustomerCount> low = perCustomer.stream()
                .filter(x -> x.interactions() <= avg)
                .sorted(Comparator.comparingLong(CustomerCount::interactions))
                .limit(10).toList();

        long newCustomers = clientRepo.findAll().stream()
                .filter(c -> c.getRegisteredDate() != null
                        && inRange(c.getRegisteredDate().toLocalDate(), start, end))
                .count();
        long activeCustomers = ordersInMonth.stream()
                .map(o -> o.getClient() == null ? null : o.getClient().getId())
                .filter(java.util.Objects::nonNull).distinct().count();
        long units = monthProducts.stream().mapToLong(ProductCount::units).sum();

        return new CustomerAnalyticsResponse(
                ym.toString(), ordersInMonth.size(), newCustomers, activeCustomers, units,
                monthProducts, fastMoving, lowestMoving, topCustomers, high, low);
    }

    /* ==================== helpers ==================== */

    private static boolean inRange(LocalDate d, LocalDate from, LocalDate to) {
        return d != null && !d.isBefore(from) && !d.isAfter(to);
    }

    private static YearMonth parseMonth(String v) {
        if (v == null || v.isBlank()) return YearMonth.now();
        try { return YearMonth.parse(v.trim()); }
        catch (RuntimeException e) { throw new IllegalArgumentException("Invalid month (expected yyyy-MM): " + v); }
    }

    private static String nz(String v) { return v == null ? "" : v; }
}
