package com.micron.backend.service;

import com.micron.backend.dto.*;
import com.micron.backend.entity.*;
import com.micron.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Phase 4 — Sales. Owns the customer-facing channels (KEY_CUSTOMER, EMAIL_POST)
 * plus Tenders, Tender Readings, Bid Bonds, Purchase Order Summary and
 * Commission. Quotation persistence is shared via QuotationService.
 */
@Service
@RequiredArgsConstructor
public class SalesService {

    private final QuotationService quotationService;
    private final QuotationRepository quotationRepo;
    private final TenderRepository tenderRepo;
    private final BidBondRepository bondRepo;
    private final PurchaseOrderSummaryRepository poRepo;
    private final CommissionRepository commissionRepo;
    private final ClientRepository clientRepo;
<<<<<<< HEAD
    private final MessageService messages;

    /* ==================== QUOTATIONS (key customer / email & post) ==================== */

    /**
     * @param channel KEY_CUSTOMER or EMAIL_POST
     * @param status  optional quotation status filter; blank or "ALL" keeps everything
     * @param q       optional free text over quotationNo, ourReference, customerName, subject
     */
    public List<Quotation> byChannel(String channel, String status, String q) {
        return quotationService.filter(
                quotationRepo.findByChannelOrderByCreatedAtDesc(parseChannel(channel)), status, q);
    }
    public Quotation getQuotation(Long id) { return quotationService.get(id); }

    public QuotationPrintResponse printQuotation(Long id) { return quotationService.print(id); }

    public String nextOurReference(String entityCode, java.time.LocalDate date) {
        return quotationService.previewOurReference(entityCode, date);
    }

=======

    /* ==================== QUOTATIONS (key customer / email & post) ==================== */

    public List<Quotation> byChannel(String channel) {
        return quotationRepo.findByChannelOrderByCreatedAtDesc(parseChannel(channel));
    }
    public Quotation getQuotation(Long id) { return quotationService.get(id); }

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Transactional
    public Quotation createQuotation(QuotationRequest r, String user) {
        String ch = r.channel() == null ? "KEY_CUSTOMER" : r.channel().trim().toUpperCase();
        if (ch.equals("PROMISE")) throw new IllegalArgumentException("PROMISE quotations belong to Procurement");
        return quotationService.create(r, user);
    }
    @Transactional
    public Quotation updateQuotation(Long id, QuotationRequest r) { return quotationService.update(id, r); }
    @Transactional
<<<<<<< HEAD
    public Quotation setQuotationStatus(Long id, String status) { return quotationService.setStatus(id, status); }
    @Transactional
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    public void deleteQuotation(Long id) { quotationService.delete(id); }

    /* ==================== TENDERS ==================== */

    public List<Tender> tenders() { return tenderRepo.findAllByOrderByCreatedAtDesc(); }
    public Tender getTender(Long id) {
        return tenderRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Tender not found: " + id));
    }

    @Transactional
    public Tender createTender(TenderRequest r, String user) {
        Tender t = new Tender();
        t.setTenderNo(QuotationService.nextNo(tenderRepo::existsByTenderNo, "TND", tenderRepo.count()));
        t.setCreatedBy(user);
        applyTender(t, r);
        return tenderRepo.save(t);
    }
    @Transactional
    public Tender updateTender(Long id, TenderRequest r) { Tender t = getTender(id); applyTender(t, r); return tenderRepo.save(t); }
    @Transactional
    public void deleteTender(Long id) { tenderRepo.delete(getTender(id)); }

    private void applyTender(Tender t, TenderRequest r) {
        t.setAdvertiseDate(r.advertiseDate()); t.setClosingDate(r.closingDate()); t.setClosingTime(r.closingTime());
        t.setCustomer(r.customer()); t.setSalesPerson(r.salesPerson()); t.setCityLocation(r.cityLocation());
        t.setReferenceNo(r.referenceNo()); t.setItemDescription(r.itemDescription()); t.setQty(r.qty());
        t.setTenderDocAmount(r.tenderDocAmount()); t.setBidBondValue(r.bidBondValue()); t.setSample(r.sample());
        t.setSampleCost(r.sampleCost()); t.setPca3(r.pca3()); t.setAuthorization(r.authorization());
        t.setValidityUpTo(r.validityUpTo()); t.setPreBidMeeting(r.preBidMeeting());
        t.setPreBidMeetingParticipation(Boolean.TRUE.equals(r.preBidMeetingParticipation()));
        t.setDue(r.due()); t.setDepositedBy(r.depositedBy());
        t.setTotalValueWithoutVat(r.totalValueWithoutVat()); t.setTotalValueWithVat(r.totalValueWithVat());
        t.setIfNoReason(r.ifNoReason());
        t.setBidBondLetterSent(Boolean.TRUE.equals(r.bidBondLetterSent()));
        t.setCommission(Boolean.TRUE.equals(r.commission()));
        t.setComplementary(r.complementary());
        if (r.outcome() != null && !r.outcome().isBlank())
            t.setOutcome(TenderOutcome.valueOf(r.outcome().trim().toUpperCase()));
    }

    @Transactional
    public Tender setTenderOutcome(Long id, String outcome, String reason) {
        Tender t = getTender(id);
        t.setOutcome(TenderOutcome.valueOf(outcome.trim().toUpperCase()));
        if (t.getOutcome() == TenderOutcome.LOST) t.setIfNoReason(reason);
        return tenderRepo.save(t);
    }

    /* ---- tender readings (child collection) ---- */
    @Transactional
    public Tender addReading(Long tenderId, TenderReadingRequest r) {
        Tender t = getTender(tenderId);
        if (r.companyName() == null || r.companyName().isBlank())
            throw new IllegalArgumentException("A reading needs a company name");
        t.getReadings().add(TenderReading.builder()
                .tenderReference(r.tenderReference() != null ? r.tenderReference() : t.getTenderNo())
                .purchaser(r.purchaser()).closingDate(r.closingDate()).itemName(r.itemName())
                .companyName(r.companyName()).qty(r.qty()).make(r.make()).model(r.model())
                .unitPrice(r.unitPrice()).vat(r.vat()).usdRate(r.usdRate()).sample(r.sample())
                .bidBond(r.bidBond()).salesPerson(r.salesPerson()).build());
        return tenderRepo.save(t);
    }
    @Transactional
    public Tender deleteReading(Long tenderId, Long readingId) {
        Tender t = getTender(tenderId);
        t.getReadings().removeIf(x -> x.getId().equals(readingId));
        return tenderRepo.save(t);
    }

    /* ==================== BID BONDS ==================== */

    public List<BidBond> bonds() { return bondRepo.findAllByOrderByCreatedAtDesc(); }
    public BidBond getBond(Long id) {
        return bondRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Bond not found: " + id));
    }
    @Transactional
    public BidBond createBond(BidBondRequest r, String user) {
        BidBond b = new BidBond();
        b.setBondNo(QuotationService.nextNo(bondRepo::existsByBondNo, "BND", bondRepo.count()));
        b.setCreatedBy(user);
        applyBond(b, r);
        return bondRepo.save(b);
    }
    @Transactional
    public BidBond updateBond(Long id, BidBondRequest r) { BidBond b = getBond(id); applyBond(b, r); return bondRepo.save(b); }
    @Transactional
    public void deleteBond(Long id) { bondRepo.delete(getBond(id)); }
    @Transactional
    public BidBond setBondStatus(Long id, String status) {
        BidBond b = getBond(id);
        b.setStatus(BondStatus.valueOf(status.trim().toUpperCase()));
        return bondRepo.save(b);
    }
    private void applyBond(BidBond b, BidBondRequest r) {
        b.setBondDate(r.bondDate()); b.setBeneficiary(r.beneficiary()); b.setItem(r.item());
        b.setBondReference(r.bondReference()); b.setCompany(r.company()); b.setBondType(r.bondType());
        b.setAmount(r.amount()); b.setBondCharges(r.bondCharges()); b.setExpiryDate(r.expiryDate());
        b.setBondAccount(r.bondAccount());
        if (r.status() != null && !r.status().isBlank())
            b.setStatus(BondStatus.valueOf(r.status().trim().toUpperCase()));
    }

    /* ==================== PURCHASE ORDER SUMMARY ==================== */

    public List<PurchaseOrderSummary> pos() { return poRepo.findAllByOrderByCreatedAtDesc(); }
    public PurchaseOrderSummary getPo(Long id) {
        return poRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Order not found: " + id));
    }
    @Transactional
    public PurchaseOrderSummary createPo(PurchaseOrderSummaryRequest r, String user) {
        PurchaseOrderSummary p = new PurchaseOrderSummary();
        p.setCreatedBy(user);
        applyPo(p, r);
<<<<<<< HEAD
        PurchaseOrderSummary saved = poRepo.save(p);
        messages.notifyAccounts(saved.getOrderNo(),
                "New purchase order " + (saved.getOrderNo() != null ? saved.getOrderNo() : "#" + saved.getId()) + " — " + poCustomer(saved),
                poDetails(saved, user));
        return saved;
    }
    @Transactional
    public PurchaseOrderSummary updatePo(Long id, PurchaseOrderSummaryRequest r) {
        PurchaseOrderSummary p = getPo(id);
        PoStatus before = p.getStatus();
        applyPo(p, r);
        PurchaseOrderSummary saved = poRepo.save(p);
        // Delivered = ready to invoice; tell accounts once, when it changes.
        if (saved.getStatus() != before && (saved.getStatus() == PoStatus.DELIVERED || saved.getStatus() == PoStatus.PARTIAL))
            messages.notifyAccounts(saved.getOrderNo(),
                    "Purchase order " + (saved.getOrderNo() != null ? saved.getOrderNo() : "#" + saved.getId())
                            + (saved.getStatus() == PoStatus.DELIVERED ? " delivered — ready to invoice" : " partly delivered"),
                    poDetails(saved, null));
        return saved;
    }

    private static String poCustomer(PurchaseOrderSummary p) {
        return p.getCustomer() != null ? p.getCustomer().getCustomerName() : (p.getCustomerName() != null ? p.getCustomerName() : "customer");
    }

    private static String poDetails(PurchaseOrderSummary p, String by) {
        return MessageService.lines(
                "Order no", p.getOrderNo(),
                "Customer", poCustomer(p),
                "Item", p.getItemDescription() != null ? p.getItemDescription() : p.getItemCode(),
                "Quantity", p.getQty(),
                "Total", p.getTotalPrice() != null ? "LKR " + p.getTotalPrice().toPlainString() : null,
                "Payment term", p.getPaymentTerm(),
                "Payment mode", p.getPaymentMode(),
                "Due", p.getDue(),
                "Status", p.getStatus(),
                "Invoice no", p.getInvoiceNo(),
                "Recorded by", by);
    }
=======
        return poRepo.save(p);
    }
    @Transactional
    public PurchaseOrderSummary updatePo(Long id, PurchaseOrderSummaryRequest r) { PurchaseOrderSummary p = getPo(id); applyPo(p, r); return poRepo.save(p); }
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    @Transactional
    public void deletePo(Long id) { poRepo.delete(getPo(id)); }
    private void applyPo(PurchaseOrderSummary p, PurchaseOrderSummaryRequest r) {
        p.setEntity(r.entity()); p.setOrderReceivedDate(r.orderReceivedDate()); p.setOrderNo(r.orderNo());
        if (r.customerId() != null)
            p.setCustomer(clientRepo.findById(r.customerId())
                    .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + r.customerId())));
        else p.setCustomer(null);
        p.setCustomerName(r.customerName());
        p.setItemCode(r.itemCode()); p.setItemDescription(r.itemDescription()); p.setQty(r.qty());
        p.setUnitPrice(r.unitPrice()); p.setVatPercent(r.vatPercent()); p.setTotalPrice(r.totalPrice());
        p.setDeliveryDate(r.deliveryDate()); p.setWarranty(r.warranty());
        p.setPaymentTerm(r.paymentTerm()); p.setPaymentMode(r.paymentMode()); p.setDue(r.due());
        p.setStockAvailability(r.stockAvailability());
        p.setPartiallyDeliveredQty(r.partiallyDeliveredQty() == null ? 0 : r.partiallyDeliveredQty());
        p.setActualDeliveryDate(r.actualDeliveryDate()); p.setDeliveryAdviceNo(r.deliveryAdviceNo());
        p.setInvoiceNo(r.invoiceNo()); p.setDeliveredBy(r.deliveredBy());
        if (r.status() != null && !r.status().isBlank())
            p.setStatus(PoStatus.valueOf(r.status().trim().toUpperCase()));
    }

    /* ==================== COMMISSION ==================== */

    public List<Commission> commissions() { return commissionRepo.findAllByOrderByCreatedAtDesc(); }
    public Commission getCommission(Long id) {
        return commissionRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Commission not found: " + id));
    }
    @Transactional
    public Commission createCommission(CommissionRequest r, String user) {
        Commission c = new Commission();
        c.setCommissionNo(QuotationService.nextNo(commissionRepo::existsByCommissionNo, "CMS", commissionRepo.count()));
        c.setCreatedBy(user);
        applyCommission(c, r);
<<<<<<< HEAD
        Commission saved = commissionRepo.save(c);
        messages.notifyAccounts(saved.getCommissionNo(),
                "Commission to pay " + saved.getCommissionNo() + " — " + (saved.getSalesPerson() != null ? saved.getSalesPerson() : "sales"),
                MessageService.lines(
                        "Sales person", saved.getSalesPerson(),
                        "PO number", saved.getPoNumber(),
                        "Invoice no", saved.getInvoiceNo(),
                        "Item", saved.getItem(),
                        "Quantity", saved.getQty(),
                        "Commission", saved.getCommission() != null ? "LKR " + saved.getCommission().toPlainString() : null,
                        "Recorded by", user));
        return saved;
=======
        return commissionRepo.save(c);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    }
    @Transactional
    public Commission updateCommission(Long id, CommissionRequest r) { Commission c = getCommission(id); applyCommission(c, r); return commissionRepo.save(c); }
    @Transactional
    public void deleteCommission(Long id) { commissionRepo.delete(getCommission(id)); }
    @Transactional
    public Commission payCommission(Long id, String method) {
        Commission c = getCommission(id);
        c.setPaidMethod(method);
        c.setPaymentDate(java.time.LocalDate.now());
        return commissionRepo.save(c);
    }
    private void applyCommission(Commission c, CommissionRequest r) {
        c.setDate(r.date()); c.setPoNumber(r.poNumber()); c.setSalesPerson(r.salesPerson());
        c.setBeneficiaryDate(r.beneficiaryDate()); c.setInvoiceNo(r.invoiceNo()); c.setItem(r.item());
        c.setQty(r.qty()); c.setQuotedPrice(r.quotedPrice()); c.setRevisedPrice(r.revisedPrice());
        c.setCommissionPerUnit(r.commissionPerUnit()); c.setCommission(r.commission());
        c.setPaidMethod(r.paidMethod()); c.setPaymentDate(r.paymentDate()); c.setReference(r.reference());
    }

    /* ==================== SUMMARY ==================== */

    public CommercialSummaryResponse summary() {
        BigDecimal activeBondVal = bonds().stream()
                .filter(b -> b.getStatus() == BondStatus.ACTIVE)
                .map(b -> b.getAmount() == null ? BigDecimal.ZERO : b.getAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pendingComm = commissions().stream()
                .filter(c -> c.getPaymentDate() == null)
                .map(c -> c.getCommission() == null ? BigDecimal.ZERO : c.getCommission())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long pendingCommCount = commissions().stream().filter(c -> c.getPaymentDate() == null).count();

        return new CommercialSummaryResponse(
                quotationRepo.countByChannel(QuoteChannel.PROMISE),
                quotationRepo.countByChannel(QuoteChannel.KEY_CUSTOMER),
                quotationRepo.countByChannel(QuoteChannel.EMAIL_POST),
                tenderRepo.countByOutcome(TenderOutcome.OPEN) + tenderRepo.countByOutcome(TenderOutcome.SUBMITTED),
                tenderRepo.countByOutcome(TenderOutcome.WON),
                tenderRepo.countByOutcome(TenderOutcome.LOST),
                bondRepo.countByStatus(BondStatus.ACTIVE), activeBondVal,
                poRepo.countByStatus(PoStatus.PENDING) + poRepo.countByStatus(PoStatus.PARTIAL),
                poRepo.countByStatus(PoStatus.DELIVERED) + poRepo.countByStatus(PoStatus.INVOICED),
                pendingCommCount, pendingComm);
    }

    /* ==================== CUSTOMERS (picker) ==================== */
    public java.util.List<Client> customers() { return clientRepo.findAll(); }

<<<<<<< HEAD
    /** Register a client without leaving the quotation screen. */
    @Transactional
    public Client createCustomer(QuoteCustomerRequest r) { return quotationService.createCustomer(r); }

    /** Mark an existing customer as a key customer (KEY) or back to REGULAR. */
    @Transactional
    public Client setCustomerType(Long id, String type) {
        Client c = clientRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Customer not found: " + id));
        String t = type == null ? "" : type.trim().toUpperCase();
        if (!t.equals("KEY") && !t.equals("REGULAR"))
            throw new IllegalArgumentException("Invalid customer type: " + type + " (expected KEY or REGULAR)");
        c.setCustomerType(CustomerType.valueOf(t));
        return clientRepo.save(c);
    }

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    private QuoteChannel parseChannel(String v) {
        try { return QuoteChannel.valueOf(v == null ? "" : v.trim().toUpperCase()); }
        catch (IllegalArgumentException e) { throw new IllegalArgumentException("Invalid channel: " + v); }
    }



}
