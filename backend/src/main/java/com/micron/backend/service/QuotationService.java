package com.micron.backend.service;

import com.micron.backend.dto.QuotationRequest;
import com.micron.backend.entity.*;
import com.micron.backend.repository.ClientRepository;
import com.micron.backend.repository.QuotationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.function.Predicate;

/**
 * Shared quotation persistence for all three channels. Computes each line's
 * total and margin, then rolls the totals up to the header, so cost, quoted,
 * VAT, grand total and profit margin are always consistent.
 */
@Service
@RequiredArgsConstructor
public class QuotationService {

    private final QuotationRepository repo;
    private final ClientRepository clientRepo;

    public Quotation get(Long id) {
        return repo.findById(id).orElseThrow(() -> new IllegalArgumentException("Quotation not found: " + id));
    }

    @Transactional
    public Quotation create(QuotationRequest r, String user) {
        Quotation q = new Quotation();
        q.setQuotationNo(nextNo(repo::existsByQuotationNo, "QUO", repo.count()));
        apply(q, r, user);
        return repo.save(q);
    }

    @Transactional
    public Quotation update(Long id, QuotationRequest r) {
        Quotation q = get(id);
        q.getLines().clear();
        apply(q, r, q.getEnteredBy());
        return repo.save(q);
    }

    @Transactional
    public void delete(Long id) { repo.delete(get(id)); }

    private void apply(Quotation q, QuotationRequest r, String user) {
        q.setChannel(parseChannel(r.channel()));
        q.setEnterDate(r.enterDate());
        q.setReceivedDate(r.receivedDate());
        q.setReceivedMode(r.receivedMode());
        q.setEnteredBy(r.enteredBy() != null ? r.enteredBy() : user);
        q.setContactNo(r.contactNo());
        q.setClosingDate(r.closingDate());
        q.setClosingTime(r.closingTime());
        q.setSendingMethod(r.sendingMethod());
        q.setQuotationStatus(r.quotationStatus());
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
        q.setSalesPerson(r.salesPerson());
        q.setContactPerson(r.contactPerson());
        q.setDelivery(r.delivery()); q.setValidity(r.validity());
        q.setWarrantyToCustomer(r.warrantyToCustomer());
        q.setCompletedDate(r.completedDate()); q.setCompletedBy(r.completedBy());
        q.setRemark(r.remark());
        q.setOrderConfirmation(Boolean.TRUE.equals(r.orderConfirmation()));
        q.setCommission(Boolean.TRUE.equals(r.commission()));
        q.setComplementary(r.complementary());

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
