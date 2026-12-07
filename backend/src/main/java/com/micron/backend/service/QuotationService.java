package com.micron.backend.service;

<<<<<<< HEAD
import com.micron.backend.dto.QuotationPrintResponse;
import com.micron.backend.dto.QuotationRequest;
import com.micron.backend.dto.QuoteCustomerRequest;
=======
import com.micron.backend.dto.QuotationRequest;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import com.micron.backend.entity.*;
import com.micron.backend.repository.ClientRepository;
import com.micron.backend.repository.QuotationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
<<<<<<< HEAD
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
=======
import java.util.List;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import java.util.function.Predicate;

/**
 * Shared quotation persistence for all three channels. Computes each line's
<<<<<<< HEAD
 * total and margin, rolls them up to the header (sub total, VAT once at the
 * bottom, grand total, profit margin), issues the printed letter reference and
 * renders the print payload, so Procurement and Sales stay thin.
=======
 * total and margin, then rolls the totals up to the header, so cost, quoted,
 * VAT, grand total and profit margin are always consistent.
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
 */
@Service
@RequiredArgsConstructor
public class QuotationService {

    private final QuotationRepository repo;
    private final ClientRepository clientRepo;

<<<<<<< HEAD
    /** The documented quotation lifecycle. Kept as text on the column: old rows hold free text. */
    public static final List<String> STATUSES =
            List.of("DRAFT", "SENT", "PENDING", "WON", "LOST", "CANCELLED");

    /** Statuses that take a quotation off the "pending" worklist. */
    public static final List<String> CLOSED_STATUSES = List.of("WON", "LOST", "CANCELLED");

    private static final List<String> ENTITY_CODES = List.of("MT", "MTH");

    private static final DateTimeFormatter REF_DATE = DateTimeFormatter.ofPattern("yy/MM/dd");
    private static final DateTimeFormatter MONTH_YEAR = DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH);

    /* ====== READS ====== */

    public Quotation get(Long id) {
        return repo.findWithLines(id).orElseThrow(() -> new IllegalArgumentException("Quotation not found: " + id));
    }

    /**
     * Optional list filters shared by both portals.
     *
     * @param status quotation status; blank or "ALL" keeps everything
     * @param q      free text over quotationNo, ourReference, customerName and subject
     */
    public List<Quotation> filter(List<Quotation> rows, String status, String q) {
        String wanted = status == null ? "" : status.trim().toUpperCase();
        String needle = q == null ? "" : q.trim().toLowerCase();
        if (wanted.isEmpty() && needle.isEmpty()) return rows;

        List<Quotation> out = new ArrayList<>();
        for (Quotation x : rows) {
            String st = x.getQuotationStatus() == null ? "" : x.getQuotationStatus().trim().toUpperCase();
            if (!wanted.isEmpty() && !"ALL".equals(wanted) && !wanted.equals(st)) continue;
            if (!needle.isEmpty() && !matches(x, needle)) continue;
            out.add(x);
        }
        return out;
    }

    private static boolean matches(Quotation x, String needle) {
        return contains(x.getQuotationNo(), needle)
                || contains(x.getOurReference(), needle)
                || contains(x.getCustomerName(), needle)
                || contains(x.getSubject(), needle);
    }

    private static boolean contains(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    /* ====== WRITES ====== */

=======
    public Quotation get(Long id) {
        return repo.findById(id).orElseThrow(() -> new IllegalArgumentException("Quotation not found: " + id));
    }

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Transactional
    public Quotation create(QuotationRequest r, String user) {
        Quotation q = new Quotation();
        q.setQuotationNo(nextNo(repo::existsByQuotationNo, "QUO", repo.count()));
        apply(q, r, user);
<<<<<<< HEAD
        q.setOurReference(nextOurReference(q.getEntityCode(), q.getLetterDate()));
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        return repo.save(q);
    }

    @Transactional
    public Quotation update(Long id, QuotationRequest r) {
        Quotation q = get(id);
        q.getLines().clear();
        apply(q, r, q.getEnteredBy());
<<<<<<< HEAD
        // A reference is issued under one entity; switching MT <-> MTH issues a fresh one.
        if (q.getOurReference() == null || q.getOurReference().isBlank()
                || !q.getOurReference().startsWith(q.getEntityCode() + "/"))
            q.setOurReference(nextOurReference(q.getEntityCode(), q.getLetterDate()));
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        return repo.save(q);
    }

    @Transactional
    public void delete(Long id) { repo.delete(get(id)); }

<<<<<<< HEAD
    /** Move a quotation along its lifecycle - DRAFT → SENT → PENDING → WON/LOST/CANCELLED. */
    @Transactional
    public Quotation setStatus(Long id, String status) {
        Quotation q = get(id);
        q.setQuotationStatus(parseStatus(status));
        return repo.save(q);
    }

    /** Register a client straight from the quotation screen. */
    @Transactional
    public Client createCustomer(QuoteCustomerRequest r) {
        if (r.customerName() == null || r.customerName().isBlank())
            throw new IllegalArgumentException("Customer name is required");
        if (r.contactNo() == null || r.contactNo().isBlank())
            throw new IllegalArgumentException("Contact number is required");

        Client c = new Client();
        c.setCustomerCode(nextNo(clientRepo::existsByCustomerCodeIgnoreCase, "CUS", clientRepo.count()));
        c.setCustomerName(r.customerName().trim());
        c.setCompany(r.company());
        c.setContactNo(r.contactNo().trim());
        c.setEmail(r.email());
        c.setAddress(r.address());
        c.setCity(r.city());
        if ("KEY".equalsIgnoreCase(r.customerType())) c.setCustomerType(CustomerType.KEY);
        return clientRepo.save(c);
    }

    private void apply(Quotation q, QuotationRequest r, String user) {
        q.setChannel(parseChannel(r.channel()));
        q.setEntityCode(parseEntityCode(r.entityCode(), q.getEntityCode()));
=======
    private void apply(Quotation q, QuotationRequest r, String user) {
        q.setChannel(parseChannel(r.channel()));
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        q.setEnterDate(r.enterDate());
        q.setReceivedDate(r.receivedDate());
        q.setReceivedMode(r.receivedMode());
        q.setEnteredBy(r.enteredBy() != null ? r.enteredBy() : user);
        q.setContactNo(r.contactNo());
        q.setClosingDate(r.closingDate());
        q.setClosingTime(r.closingTime());
        q.setSendingMethod(r.sendingMethod());
<<<<<<< HEAD
        q.setQuotationStatus(r.quotationStatus() == null || r.quotationStatus().isBlank()
                ? orDefault(q.getQuotationStatus(), "DRAFT") : parseStatus(r.quotationStatus()));
=======
        q.setQuotationStatus(r.quotationStatus());
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        q.setJobComplete(Boolean.TRUE.equals(r.jobComplete()));
        q.setType(r.type()); q.setAction(r.action()); q.setVersion(r.version());
        q.setEntity(r.entity()); q.setTitle(r.title()); q.setReferenceNo(r.referenceNo());
        q.setColumn1(r.column1()); q.setColumn2(r.column2()); q.setLocation(r.location());
        q.setCustomerReference(r.customerReference());
        if (r.customerId() != null)
            q.setCustomer(clientRepo.findById(r.customerId())
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + r.customerId())));
        else q.setCustomer(null);
        q.setCustomerName(r.customerName());
<<<<<<< HEAD
        q.setCustomerAddress(r.customerAddress());
        q.setSalesPerson(r.salesPerson());
        q.setContactPerson(r.contactPerson());
        q.setLetterDate(r.letterDate() != null ? r.letterDate()
                : (q.getLetterDate() != null ? q.getLetterDate() : LocalDate.now()));
        q.setSubject(r.subject());
        q.setDelivery(orDefault(r.delivery(), orDefault(q.getDelivery(), "within 1 week from the date of purchase order")));
        q.setValidity(orDefault(r.validity(), orDefault(q.getValidity(), "90 Days")));
        q.setPaymentTerms(orDefault(r.paymentTerms(), orDefault(q.getPaymentTerms(), "30 days credit")));
        q.setWarrantyToCustomer(orDefault(r.warrantyToCustomer(),
                orDefault(q.getWarrantyToCustomer(), "1 year warranty for manufacture's defects only")));
        q.setVatNo(orDefault(r.vatNo(), orDefault(q.getVatNo(), "103047234 - 7000")));
        q.setCurrencyNote(orDefault(r.currencyNote(), orDefault(q.getCurrencyNote(),
                "**Prices are subjected to foreign currency (USD) appreciation more than 10%**")));
        q.setSignatoryName(orDefault(r.signatoryName(), orDefault(q.getSignatoryName(), "Chaminda Niroshana")));
        q.setSignatoryTitle(orDefault(r.signatoryTitle(), orDefault(q.getSignatoryTitle(), "Director")));
        q.setSignatoryContact(orDefault(r.signatoryContact(), orDefault(q.getSignatoryContact(), "0777 188 378")));
=======
        q.setSalesPerson(r.salesPerson());
        q.setContactPerson(r.contactPerson());
        q.setDelivery(r.delivery()); q.setValidity(r.validity());
        q.setWarrantyToCustomer(r.warrantyToCustomer());
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        q.setCompletedDate(r.completedDate()); q.setCompletedBy(r.completedBy());
        q.setRemark(r.remark());
        q.setOrderConfirmation(Boolean.TRUE.equals(r.orderConfirmation()));
        q.setCommission(Boolean.TRUE.equals(r.commission()));
        q.setComplementary(r.complementary());

<<<<<<< HEAD
        BigDecimal headerVat = r.vatPercent() != null ? r.vatPercent()
                : (q.getVatPercent() != null ? q.getVatPercent() : new BigDecimal("18.00"));
        q.setVatPercent(headerVat);

        BigDecimal tCost = BigDecimal.ZERO, tNet = BigDecimal.ZERO, tMargin = BigDecimal.ZERO;

        if (r.lines() != null) {
            for (QuotationRequest.Line l : r.lines()) {
                if (blank(l.item()) && blank(l.description())) continue;
                int qty = l.qty() == null ? 1 : l.qty();
                BigDecimal cost = nz(l.costPrice()), quoted = nz(l.quotedPrice());
                BigDecimal vatPct = l.vatPercent() != null ? l.vatPercent() : headerVat;
                BigDecimal qtyBd = BigDecimal.valueOf(qty);
                // The letter shows Sub Total = unit price x qty; VAT is added once at the bottom.
                BigDecimal lineNet = quoted.multiply(qtyBd);
                BigDecimal margin = quoted.subtract(cost).multiply(qtyBd);

                QuotationLine line = QuotationLine.builder()
                        .item(l.item()).description(l.description()).pageYield(l.pageYield())
                        .imageBase64(l.imageBase64())
                        .qty(qty).vendor(l.vendor()).brand(l.brand()).model(l.model())
                        .warranty(l.warranty()).costPrice(cost).quotedPrice(quoted).vatPercent(vatPct)
                        .totalPrice(lineNet).lineMargin(margin).build();
                q.getLines().add(line);

                tCost = tCost.add(cost.multiply(qtyBd));
                tNet = tNet.add(lineNet);
                tMargin = tMargin.add(margin);
            }
        }

        BigDecimal totalVat = tNet.multiply(headerVat).movePointLeft(2);
        q.setSubTotal(tNet);
        q.setTotalCost(tCost);
        q.setTotalQuoted(tNet);
        q.setTotalVat(totalVat);
        q.setGrandTotal(tNet.add(totalVat));
        q.setProfitMargin(tMargin);
    }

    /* ====== OUR REFERENCE ====== */

    /**
     * Issues the next letter reference, {@code MTH/YY/MM/DD-NN} (MT/... when the
     * quotation is raised under the MT entity). NN restarts at 01 each day; the
     * loop steps past any number already taken so the column stays unique.
     */
    /** The reference the next save would issue — shown on the form before saving, nothing is reserved. */
    public String previewOurReference(String entityCode, LocalDate date) {
        return nextOurReference(parseEntityCode(entityCode, null), date);
    }

    private String nextOurReference(String entityCode, LocalDate date) {
        LocalDate on = date != null ? date : LocalDate.now();
        String prefix = (entityCode == null ? "MTH" : entityCode) + "/" + on.format(REF_DATE) + "-";
        long n = repo.countByOurReferenceStartingWith(prefix) + 1;
        String ref;
        do { ref = prefix + String.format("%02d", n++); } while (repo.existsByOurReference(ref));
        return ref;
    }

    /* ====== PRINT ====== */

    /** Build the printable letter: every value the document shows, pre-formatted. */
    public QuotationPrintResponse print(Long id) {
        Quotation q = get(id);

        List<QuotationPrintResponse.PrintLine> rows = new ArrayList<>();
        int no = 1;
        for (QuotationLine l : q.getLines()) {
            rows.add(new QuotationPrintResponse.PrintLine(
                    no++,
                    !blank(l.getDescription()) ? l.getDescription() : l.getItem(),
                    l.getPageYield(), l.getImageBase64(),
                    l.getQty(), l.getQuotedPrice(), l.getTotalPrice()));
        }

        return new QuotationPrintResponse(
                q.getId(), q.getQuotationNo(), q.getOurReference(), q.getQuotationStatus(),
                q.getLetterDate(), longDate(q.getLetterDate()), closingText(q.getClosingDate(), q.getClosingTime()),
                q.getCustomerName(), addressLines(q.getCustomerAddress()),
                q.getSubject(), q.getCustomerReference(),
                rows,
                q.getSubTotal(), q.getVatPercent(), q.getTotalVat(), q.getGrandTotal(),
                q.getVatNo(), q.getCurrencyNote(),
                new QuotationPrintResponse.Terms(q.getValidity(), q.getPaymentTerms(),
                        q.getDelivery(), q.getWarrantyToCustomer()),
                new QuotationPrintResponse.Signatory(q.getSignatoryName(), q.getSignatoryTitle(),
                        q.getSignatoryContact()),
                new QuotationPrintResponse.Company(
                        "Micron Technology Holdings (Pvt) Ltd",
                        "No 1003A, Pahalawela Road, Pelawatta, Battaramulla",
                        "077 2409641",
                        "sales@microntechholdings.com",
                        "www.microntechholdings.com"));
    }

    /** "31st July 2026" - null-safe. */
    static String longDate(LocalDate d) {
        if (d == null) return null;
        return d.getDayOfMonth() + ordinal(d.getDayOfMonth()) + " " + d.format(MONTH_YEAR);
    }

    /** "5th of August 2026 at 10.00 A.M." - null when the quotation has no closing date. */
    static String closingText(LocalDate d, String time) {
        if (d == null) return null;
        String text = d.getDayOfMonth() + ordinal(d.getDayOfMonth()) + " of " + d.format(MONTH_YEAR);
        return blank(time) ? text : text + " at " + time.trim();
    }

    /** English ordinal suffix: 1st, 2nd, 3rd, 4th ... 11th, 12th, 13th ... 21st. */
    static String ordinal(int day) {
        if (day >= 11 && day <= 13) return "th";
        return switch (day % 10) {
            case 1 -> "st";
            case 2 -> "nd";
            case 3 -> "rd";
            default -> "th";
        };
    }

    /** Split the free-text address block into the lines the letter stacks. */
    static List<String> addressLines(String address) {
        List<String> out = new ArrayList<>();
        if (address == null) return out;
        for (String part : address.split("\\r?\\n")) {
            String line = part.trim();
            if (!line.isEmpty()) out.add(line);
        }
        return out;
    }

    /* ====== HELPERS ====== */

    private static boolean blank(String v) { return v == null || v.isBlank(); }

    private static String orDefault(String v, String fallback) { return blank(v) ? fallback : v; }

    private static BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }

    /** Normalise to upper case and reject anything outside the documented set. */
    static String parseStatus(String v) {
        String s = v == null ? "" : v.trim().toUpperCase();
        if (s.isEmpty()) return "DRAFT";
        if (!STATUSES.contains(s))
            throw new IllegalArgumentException("Invalid quotation status: " + v + " (expected one of " + STATUSES + ")");
        return s;
    }

    /** MT or MTH - drives the printed reference prefix. */
    static String parseEntityCode(String v, String current) {
        String s = v == null ? "" : v.trim().toUpperCase();
        if (s.isEmpty()) return blank(current) ? "MTH" : current;
        if (!ENTITY_CODES.contains(s))
            throw new IllegalArgumentException("Invalid entity code: " + v + " (expected MT or MTH)");
        return s;
    }

=======
        BigDecimal tCost = BigDecimal.ZERO, tQuoted = BigDecimal.ZERO,
                   tVat = BigDecimal.ZERO, tGrand = BigDecimal.ZERO, tMargin = BigDecimal.ZERO;

        if (r.lines() != null) {
            for (QuotationRequest.Line l : r.lines()) {
                if (l.item() == null || l.item().isBlank()) continue;
                int qty = l.qty() == null ? 1 : l.qty();
                BigDecimal cost = nz(l.costPrice()), quoted = nz(l.quotedPrice()), vatPct = nz(l.vatPercent());
                BigDecimal qtyBd = BigDecimal.valueOf(qty);
                BigDecimal lineNet = quoted.multiply(qtyBd);
                BigDecimal lineVat = lineNet.multiply(vatPct).movePointLeft(2);
                BigDecimal lineTotal = lineNet.add(lineVat);
                BigDecimal margin = quoted.subtract(cost).multiply(qtyBd);

                QuotationLine line = QuotationLine.builder()
                        .item(l.item()).qty(qty).vendor(l.vendor()).brand(l.brand()).model(l.model())
                        .warranty(l.warranty()).costPrice(cost).quotedPrice(quoted).vatPercent(vatPct)
                        .totalPrice(lineTotal).lineMargin(margin).build();
                q.getLines().add(line);

                tCost = tCost.add(cost.multiply(qtyBd));
                tQuoted = tQuoted.add(lineNet);
                tVat = tVat.add(lineVat);
                tGrand = tGrand.add(lineTotal);
                tMargin = tMargin.add(margin);
            }
        }
        q.setTotalCost(tCost); q.setTotalQuoted(tQuoted); q.setTotalVat(tVat);
        q.setGrandTotal(tGrand); q.setProfitMargin(tMargin);
    }

    private static BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    private QuoteChannel parseChannel(String v) {
        try { return QuoteChannel.valueOf(v == null ? "" : v.trim().toUpperCase()); }
        catch (IllegalArgumentException e) { throw new IllegalArgumentException("Invalid channel: " + v); }
    }

    static String nextNo(Predicate<String> exists, String prefix, long start) {
        long n = start + 1; String no;
        do { no = String.format("%s-%05d", prefix, n++); } while (exists.test(no));
        return no;
    }
}
