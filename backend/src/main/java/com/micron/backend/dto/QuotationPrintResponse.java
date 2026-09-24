package com.micron.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Everything the printed quotation letter renders, already formatted where the
 * formatting is fiddly (ordinal dates, the closing sentence, the address block
 * split into lines). The frontend draws the letterhead from {@link Company}
 * and never has to reach back for a second call.
 */
public record QuotationPrintResponse(
        Long id,
        String quotationNo,
        String ourReference,
        String quotationStatus,
        LocalDate letterDate,
        /** "31st July 2026" */
        String letterDateText,
        /** "5th of August 2026 at 10.00 A.M." - null when there is no closing date. */
        String closingText,
        String customerName,
        List<String> customerAddressLines,
        String subject,
        /** Customer's own reference, printed as "Ref No: ...". */
        String customerRefNo,
        List<PrintLine> lines,
        BigDecimal subTotal,
        BigDecimal vatPercent,
        BigDecimal totalVat,
        BigDecimal grandTotal,
        String vatNo,
        String currencyNote,
        Terms terms,
        Signatory signatory,
        Company company
) {
    /** One row of the items / price table. unitPrice and totalPrice exclude VAT. */
    public record PrintLine(
            int no, String description, String pageYield, String imageBase64,
            Integer qty, BigDecimal unitPrice, BigDecimal totalPrice
    ) {}

    public record Terms(String validity, String payment, String delivery, String warranty) {}

    public record Signatory(String name, String title, String contact) {}

    /** Static letterhead block - same on every quotation. */
    public record Company(String name, String address, String hotline, String email, String web) {}
}
