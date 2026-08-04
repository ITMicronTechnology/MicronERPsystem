package com.micron.backend.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Record a stock movement. quantity is positive for IN/OUT and signed for
 * ADJUSTMENT. Optional serials are registered (IN) or checked out (OUT):
 * on IN each entry creates/returns a SerialNumber in this warehouse;
 * on OUT each listed serial is marked OUT and detached from the warehouse.
 */
public record StockTxnRequest(
        Long itemId,
        Long warehouseId,
        String txnType,          // IN | OUT | ADJUSTMENT
        Integer quantity,
        String reference,
        String remarks,
        List<SerialEntry> serials,
        LocalDate warrantyStartDate,   // applied to serials on IN (optional)
        LocalDate warrantyEndDate
) {
    public record SerialEntry(String serialNo, String imei) {}
}
