package com.micron.backend.service;

import com.micron.backend.dto.RepairItemDto;
import com.micron.backend.dto.SupplierStatsResponse;
import com.micron.backend.entity.Item;
import com.micron.backend.entity.JobStatus;
import com.micron.backend.entity.SupportJob;
import com.micron.backend.entity.Supplier;
import com.micron.backend.entity.TechnicalResponse;
import com.micron.backend.repository.ItemRepository;
import com.micron.backend.repository.SupportJobRepository;
import com.micron.backend.repository.TechnicalResponseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * The two admin "Stocks" lists that are not stock rows: units currently in for
 * repair, and the repair history - plus the supplier ranking shown in the
 * Suppliers section.
 */
@Service
@RequiredArgsConstructor
public class RepairItemsService {

    private final SupportJobRepository jobRepo;
    private final TechnicalResponseRepository responseRepo;
    private final ItemRepository itemRepo;

    /* ==================== REPAIR ITEMS ==================== */

    /** Units still in for repair (anything not completed). */
    public List<RepairItemDto> repairItems(String q) {
        return collect(q, false);
    }

    /** Units whose repair is finished. */
    public List<RepairItemDto> repairHistory(String q) {
        return collect(q, true);
    }

    private List<RepairItemDto> collect(String q, boolean completed) {
        String needle = q == null ? "" : q.trim().toLowerCase();
        List<RepairItemDto> out = new ArrayList<>();

        for (SupportJob j : jobRepo.findAllByOrderByCreatedAtDesc()) {
            boolean done = j.getStatus() == JobStatus.COMPLETED;
            if (done != completed) continue;

            TechnicalResponse resp = responseRepo.findByJobId(j.getId()).orElse(null);
            RepairItemDto dto = RepairItemDto.of(j, resp);
            if (needle.isEmpty() || matches(dto, needle)) out.add(dto);
        }
        return out;
    }

    private static boolean matches(RepairItemDto d, String needle) {
        return contains(d.jobNo(), needle)
                || contains(d.customerName(), needle)
                || contains(d.company(), needle)
                || contains(d.productName(), needle)
                || contains(d.productType(), needle)
                || contains(d.serial(), needle)
                || contains(d.invoice(), needle)
                || contains(d.assignedToName(), needle)
                || contains(d.reportedIssue(), needle);
    }

    private static boolean contains(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    /* ==================== SUPPLIER RANKING ==================== */

    /**
     * Top suppliers by products received — this week, this month and this year.
     * Windows are calendar-based (week starts Monday), matching every other
     * period filter in the ERP.
     */
    public SupplierStatsResponse supplierStats() {
        LocalDate today = LocalDate.now();
        return new SupplierStatsResponse(
                rank(today.with(java.time.DayOfWeek.MONDAY)),
                rank(today.withDayOfMonth(1)),
                rank(today.withDayOfYear(1)));
    }

    private List<SupplierStatsResponse.SupplierStat> rank(LocalDate from) {
        Map<Long, long[]> totals = new LinkedHashMap<>();       // supplierId -> [products, units]
        Map<Long, Supplier> suppliers = new LinkedHashMap<>();
        Map<Long, LocalDate> lastSupplied = new LinkedHashMap<>();

        for (Item item : itemRepo.findAll()) {
            Supplier s = item.getSupplier();
            if (s == null || item.getCreatedAt() == null) continue;

            LocalDate received = item.getCreatedAt().toLocalDate();
            if (received.isBefore(from)) continue;

            long[] slot = totals.computeIfAbsent(s.getId(), k -> new long[2]);
            slot[0]++;
            slot[1] += item.getQuantity() == null ? 0 : item.getQuantity();
            suppliers.putIfAbsent(s.getId(), s);

            LocalDate seen = lastSupplied.get(s.getId());
            if (seen == null || received.isAfter(seen)) lastSupplied.put(s.getId(), received);
        }

        List<SupplierStatsResponse.SupplierStat> out = new ArrayList<>();
        totals.forEach((id, v) -> {
            Supplier s = suppliers.get(id);
            out.add(new SupplierStatsResponse.SupplierStat(
                    id, s.getSupplierName(), s.getContactPerson(), v[0], v[1], lastSupplied.get(id)));
        });

        out.sort(Comparator
                .comparingLong(SupplierStatsResponse.SupplierStat::products).reversed()
                .thenComparing(Comparator.comparingLong(SupplierStatsResponse.SupplierStat::units).reversed()));
        return out.size() > 10 ? out.subList(0, 10) : out;
    }
}
