package com.micron.backend.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * "Which suppliers produce a lot of products for us" - the ranked lists shown
 * in the admin Suppliers section.
 */
public record SupplierStatsResponse(
        /** Since Monday of the current week. */
        List<SupplierStat> weekly,
        List<SupplierStat> monthly,
        List<SupplierStat> annually
) {
    /** One supplier's contribution over a window. */
    public record SupplierStat(
            Long supplierId,
            String supplierName,
            String contactPerson,
            long products,          // distinct item records received
            long units,             // total quantity across those items
            LocalDate lastSupplied
    ) {}
}
