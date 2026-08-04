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

/**
 * Phase 3 — Procurement. Owns the PROMISE quotation channel (the sourcing /
 * costing register). Quotation persistence itself is shared with Sales through
 * QuotationService; this service is the procurement-facing entry point and is
 * where PROMISE-only rules live.
 */
@Service
@RequiredArgsConstructor
public class ProcurementService {

    private final QuotationService quotationService;
    private final QuotationRepository quotationRepo;
    private final ClientRepository clientRepo;

    public List<Quotation> promises() {
        return quotationRepo.findByChannelOrderByCreatedAtDesc(QuoteChannel.PROMISE);
    }

    public Quotation get(Long id) { return quotationService.get(id); }

    @Transactional
    public Quotation create(QuotationRequest r, String user) {
        return quotationService.create(force(r, "PROMISE"), user);
    }

    @Transactional
    public Quotation update(Long id, QuotationRequest r) {
        return quotationService.update(id, force(r, "PROMISE"));
    }

    @Transactional
    public void delete(Long id) { quotationService.delete(id); }

    public long count() { return quotationRepo.countByChannel(QuoteChannel.PROMISE); }
    public BigDecimal totalMargin() {
        return promises().stream().map(Quotation::getProfitMargin)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public java.util.List<com.micron.backend.entity.Client> customers() { return clientRepo.findAll(); }

    /** Force the channel regardless of what the client sent. */
    private QuotationRequest force(QuotationRequest r, String channel) {
        return new QuotationRequest(channel,
                r.enterDate(), r.receivedDate(), r.receivedMode(), r.enteredBy(), r.contactNo(),
                r.closingDate(), r.closingTime(), r.sendingMethod(), r.quotationStatus(), r.jobComplete(),
                r.type(), r.action(), r.version(), r.entity(), r.title(), r.referenceNo(),
                r.column1(), r.column2(), r.location(), r.customerReference(), r.customerId(), r.customerName(),
                r.salesPerson(), r.contactPerson(), r.delivery(), r.validity(), r.warrantyToCustomer(),
                r.completedDate(), r.completedBy(), r.remark(), r.orderConfirmation(), r.commission(),
                r.complementary(), r.lines());
    }
}
