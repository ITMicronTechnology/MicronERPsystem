package com.micron.backend.service;

<<<<<<< HEAD
import com.micron.backend.dto.ItemStockSummary;
import com.micron.backend.dto.ProcurementDashboardResponse;
import com.micron.backend.dto.QuotationPrintResponse;
import com.micron.backend.dto.QuotationRequest;
import com.micron.backend.dto.QuoteCustomerRequest;
import com.micron.backend.entity.*;
import com.micron.backend.repository.BidBondRepository;
import com.micron.backend.repository.ClientRepository;
import com.micron.backend.repository.QuotationRepository;
import com.micron.backend.repository.StockTransactionRepository;
import com.micron.backend.repository.TenderRepository;
=======
import com.micron.backend.dto.QuotationRequest;
import com.micron.backend.entity.*;
import com.micron.backend.repository.ClientRepository;
import com.micron.backend.repository.QuotationRepository;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
<<<<<<< HEAD
import java.time.LocalDate;
import java.util.ArrayList;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import java.util.List;

/**
 * Phase 3 — Procurement. Owns the PROMISE quotation channel (the sourcing /
<<<<<<< HEAD
 * costing register) and the procurement dashboard. Quotation persistence
 * itself is shared with Sales through QuotationService; this service is the
 * procurement-facing entry point and is where PROMISE-only rules live.
=======
 * costing register). Quotation persistence itself is shared with Sales through
 * QuotationService; this service is the procurement-facing entry point and is
 * where PROMISE-only rules live.
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
 */
@Service
@RequiredArgsConstructor
public class ProcurementService {

    private final QuotationService quotationService;
    private final QuotationRepository quotationRepo;
    private final ClientRepository clientRepo;
<<<<<<< HEAD
    private final TenderRepository tenderRepo;
    private final BidBondRepository bondRepo;
    private final InventoryService inventoryService;
    private final StockTransactionRepository txnRepo;

    /* ====== PROMISE QUOTATIONS ====== */

    /**
     * @param status optional quotation status filter; blank or "ALL" keeps everything
     * @param q      optional free text over quotationNo, ourReference, customerName, subject
     */
    public List<Quotation> promises(String status, String q) {
        return quotationService.filter(
                quotationRepo.findByChannelOrderByCreatedAtDesc(QuoteChannel.PROMISE), status, q);
=======

    public List<Quotation> promises() {
        return quotationRepo.findByChannelOrderByCreatedAtDesc(QuoteChannel.PROMISE);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    }

    public Quotation get(Long id) { return quotationService.get(id); }

<<<<<<< HEAD
    public QuotationPrintResponse print(Long id) { return quotationService.print(id); }

    public String nextOurReference(String entityCode, java.time.LocalDate date) {
        return quotationService.previewOurReference(entityCode, date);
    }

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Transactional
    public Quotation create(QuotationRequest r, String user) {
        return quotationService.create(force(r, "PROMISE"), user);
    }

    @Transactional
    public Quotation update(Long id, QuotationRequest r) {
        return quotationService.update(id, force(r, "PROMISE"));
    }

    @Transactional
<<<<<<< HEAD
    public Quotation setStatus(Long id, String status) { return quotationService.setStatus(id, status); }

    @Transactional
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    public void delete(Long id) { quotationService.delete(id); }

    public long count() { return quotationRepo.countByChannel(QuoteChannel.PROMISE); }
    public BigDecimal totalMargin() {
<<<<<<< HEAD
        return promises(null, null).stream().map(Quotation::getProfitMargin)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /* ====== DASHBOARD ====== */

    /**
     * Pending-quotation counters and worklist, the tender / bond headlines and
     * a read-only stock section. Stock comes straight from InventoryService so
     * there is exactly one place that knows how a stock position is computed.
     */
    public ProcurementDashboardResponse dashboard() {
        LocalDate monthStart = LocalDate.now().withDayOfMonth(1);

        long pending = 0, thisMonth = 0, won = 0, lost = 0;
        List<ProcurementDashboardResponse.QuotationSummary> pendingList = new ArrayList<>();

        for (Quotation x : quotationRepo.findAllByOrderByCreatedAtDesc()) {
            String st = x.getQuotationStatus() == null ? "" : x.getQuotationStatus().trim().toUpperCase();
            boolean open = !QuotationService.CLOSED_STATUSES.contains(st);
            if (open) {
                pending++;
                pendingList.add(new ProcurementDashboardResponse.QuotationSummary(
                        x.getId(), x.getQuotationNo(), x.getOurReference(), x.getCustomerName(),
                        x.getSubject(), x.getClosingDate(), x.getQuotationStatus(), x.getGrandTotal()));
            }
            boolean inMonth = x.getCreatedAt() != null
                    && !x.getCreatedAt().toLocalDate().isBefore(monthStart);
            if (inMonth) {
                thisMonth++;
                if ("WON".equals(st)) won++;
                if ("LOST".equals(st)) lost++;
            }
        }

        List<ItemStockSummary> stock = inventoryService.stockSummary();
        List<StockTransaction> history = txnRepo.findTop50ByOrderByCreatedAtDesc();

        return new ProcurementDashboardResponse(
                pending, thisMonth, won, lost,
                tenderRepo.count(),
                tenderRepo.countByOutcome(TenderOutcome.OPEN) + tenderRepo.countByOutcome(TenderOutcome.SUBMITTED),
                bondRepo.countByStatus(BondStatus.ACTIVE),
                pendingList, stock, history);
    }

    /* ====== CUSTOMERS ====== */

    public List<Client> customers() { return clientRepo.findAll(); }

    @Transactional
    public Client createCustomer(QuoteCustomerRequest r) { return quotationService.createCustomer(r); }

    /** Force the channel regardless of what the client sent. */
    private QuotationRequest force(QuotationRequest r, String channel) {
        return new QuotationRequest(channel, r.entityCode(),
=======
        return promises().stream().map(Quotation::getProfitMargin)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public java.util.List<com.micron.backend.entity.Client> customers() { return clientRepo.findAll(); }

    /** Force the channel regardless of what the client sent. */
    private QuotationRequest force(QuotationRequest r, String channel) {
        return new QuotationRequest(channel,
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                r.enterDate(), r.receivedDate(), r.receivedMode(), r.enteredBy(), r.contactNo(),
                r.closingDate(), r.closingTime(), r.sendingMethod(), r.quotationStatus(), r.jobComplete(),
                r.type(), r.action(), r.version(), r.entity(), r.title(), r.referenceNo(),
                r.column1(), r.column2(), r.location(), r.customerReference(), r.customerId(), r.customerName(),
<<<<<<< HEAD
                r.customerAddress(), r.salesPerson(), r.contactPerson(), r.letterDate(), r.subject(),
                r.delivery(), r.validity(), r.paymentTerms(), r.warrantyToCustomer(),
                r.vatPercent(), r.vatNo(), r.currencyNote(),
                r.signatoryName(), r.signatoryTitle(), r.signatoryContact(),
=======
                r.salesPerson(), r.contactPerson(), r.delivery(), r.validity(), r.warrantyToCustomer(),
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                r.completedDate(), r.completedBy(), r.remark(), r.orderConfirmation(), r.commission(),
                r.complementary(), r.lines());
    }
}
