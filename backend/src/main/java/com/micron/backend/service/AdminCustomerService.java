package com.micron.backend.service;

import com.micron.backend.dto.*;
import com.micron.backend.entity.*;
import com.micron.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Customer Management for Admin / System Admin: the customer register itself
 * plus the orders, invoice references, returns and communication history that
 * hang off it, and the dashboard and reports built from all four.
 *
 * Named to match AdminCustomerController - the older CustomerManagementService
 * is the CM department's repair-workshop module (/api/cm) and is unrelated.
 */
@Service
@RequiredArgsConstructor
public class AdminCustomerService {

    private final ClientRepository clientRepo;
    private final CustomerOrderRepository orderRepo;
    private final CustomerInvoiceRepository invoiceRepo;
    private final ProductReturnRepository returnRepo;
    private final CustomerCommunicationRepository communicationRepo;
    private final EmployeeRepository employeeRepo;
    private final MessageService messages;

    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    /** One activity row plus the instant it sorts on. */
    private record Stamped(LocalDateTime at, CustomerDashboardResponse.ActivityRec rec) {}

    /* ==================== DASHBOARD ==================== */

    public CustomerDashboardResponse dashboard() {
        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate yearStart = today.withDayOfYear(1);

        List<CustomerDashboardResponse.ActivityRec> recent = feed(
                orderRepo.findAllByOrderByCreatedAtDesc(),
                invoiceRepo.findAllByOrderByInvoiceDateDesc(),
                returnRepo.findAllByOrderByCreatedAtDesc(),
                communicationRepo.findAllByOrderByCommunicatedOnDesc(),
                12);

        return new CustomerDashboardResponse(
                clientRepo.count(),
                clientRepo.countByStatusIgnoreCase("Active"),
                clientRepo.countByStatusIgnoreCase("Inactive"),
                clientRepo.findByRegisteredDateGreaterThanEqualOrderByRegisteredDateDesc(monthStart.atStartOfDay()).size(),
                clientRepo.countByCustomerType(CustomerType.KEY),
                clientRepo.countByCustomerType(CustomerType.REGULAR),
                recent,
                topCustomers(monthStart, monthStart.plusMonths(1).minusDays(1)),
                topCustomers(yearStart, yearStart.plusYears(1).minusDays(1)));
    }

    /**
     * Customers ranked by how much they ordered inside a window. Cancelled
     * orders don't count; ties on order count are broken on units.
     */
    private List<CustomerDashboardResponse.TopCustomer> topCustomers(LocalDate from, LocalDate to) {
        Map<Long, long[]> tally = new LinkedHashMap<>();     // customerId -> { orders, units }
        Map<Long, Client> customers = new LinkedHashMap<>();

        for (CustomerOrder o : orderRepo.findPlacedBetween(from, to, OrderStatus.CANCELLED)) {
            Client c = o.getClient();
            if (c == null || c.getId() == null) continue;
            customers.putIfAbsent(c.getId(), c);
            long[] slot = tally.computeIfAbsent(c.getId(), k -> new long[2]);
            slot[0]++;
            for (CustomerOrderLine l : o.getLines())
                slot[1] += l.getQuantity() == null ? 0 : l.getQuantity();
        }

        List<CustomerDashboardResponse.TopCustomer> out = new ArrayList<>();
        tally.forEach((id, v) -> {
            Client c = customers.get(id);
            out.add(new CustomerDashboardResponse.TopCustomer(
                    id, c.getCustomerName(), c.getCompany(), v[0], v[1],
                    c.getLastOrderDate() != null ? c.getLastOrderDate().toString() : null));
        });

        // Most orders first, then most units.
        out.sort((a, b) -> a.orders() != b.orders()
                ? Long.compare(b.orders(), a.orders())
                : Long.compare(b.units(), a.units()));
        return out.stream().limit(10).toList();
    }

    /** Orders, invoices, returns and communications merged newest-first. */
    private List<CustomerDashboardResponse.ActivityRec> feed(List<CustomerOrder> orders,
                                                            List<CustomerInvoice> invoices,
                                                            List<ProductReturn> returns,
                                                            List<CustomerCommunication> comms,
                                                            int limit) {
        List<Stamped> all = new ArrayList<>();

        for (CustomerOrder o : orders)
            all.add(new Stamped(o.getCreatedAt(), new CustomerDashboardResponse.ActivityRec(
                    stamp(o.getCreatedAt()), nameOf(o.getClient()), "ORDER",
                    "Order " + o.getOrderNo() + " - " + name(o.getStatus()))));

        for (CustomerInvoice i : invoices)
            all.add(new Stamped(i.getInvoiceDate() != null ? i.getInvoiceDate().atStartOfDay() : null,
                    new CustomerDashboardResponse.ActivityRec(
                            stamp(i.getInvoiceDate()), nameOf(i.getClient()), "INVOICE",
                            "Invoice " + i.getInvoiceNo() + " - " + name(i.getStatus()))));

        for (ProductReturn p : returns)
            all.add(new Stamped(p.getCreatedAt(), new CustomerDashboardResponse.ActivityRec(
                    stamp(p.getCreatedAt()), nameOf(p.getClient()), "RETURN",
                    "Return " + p.getReturnNo() + " - " + name(p.getStatus()))));

        for (CustomerCommunication c : comms)
            all.add(new Stamped(c.getCommunicatedOn(), new CustomerDashboardResponse.ActivityRec(
                    stamp(c.getCommunicatedOn()), nameOf(c.getClient()), name(c.getType()),
                    c.getSubject() != null && !c.getSubject().isBlank() ? c.getSubject() : c.getDetails())));

        // Newest first; anything undated sinks to the bottom.
        all.sort((a, b) -> {
            if (a.at() == null) return b.at() == null ? 0 : 1;
            if (b.at() == null) return -1;
            return b.at().compareTo(a.at());
        });

        List<CustomerDashboardResponse.ActivityRec> out = new ArrayList<>();
        for (Stamped s : all) {
            if (out.size() >= limit) break;
            out.add(s.rec());
        }
        return out;
    }

    /* ==================== CUSTOMERS ==================== */

    /**
     * Customer list.
     *
     * @param q      free-text over name, company, contact person, phone, email or code
     * @param type   KEY / REGULAR; blank or "ALL" returns both
     * @param status Active / Inactive; blank or "ALL" returns both
     */
    public List<Client> list(String q, String type, String status) {
        String needle = q == null ? "" : q.trim().toLowerCase();
        String wantedType = type == null ? "" : type.trim().toUpperCase();
        String wantedStatus = status == null ? "" : status.trim();

        List<Client> out = new ArrayList<>();
        for (Client c : clientRepo.findAllByOrderByIdDesc()) {
            if (!wantedType.isEmpty() && !"ALL".equals(wantedType)
                    && (c.getCustomerType() == null || !wantedType.equals(c.getCustomerType().name()))) continue;
            if (!wantedStatus.isEmpty() && !"ALL".equalsIgnoreCase(wantedStatus)
                    && !wantedStatus.equalsIgnoreCase(c.getStatus())) continue;
            if (!needle.isEmpty() && !matches(c, needle)) continue;
            out.add(c);
        }
        return out;
    }

    public Client get(Long id) {
        return clientRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + id));
    }

    @Transactional
    public Client create(CustomerRequest r) {
        Client c = new Client();
        String code = r.customerCode() == null || r.customerCode().isBlank()
                ? QuotationService.nextNo(clientRepo::existsByCustomerCodeIgnoreCase, "CUS", clientRepo.count())
                : r.customerCode().trim();
        if (clientRepo.existsByCustomerCodeIgnoreCase(code))
            throw new IllegalArgumentException("Customer code already in use: " + code);
        c.setCustomerCode(code);
        apply(c, r);
        return clientRepo.save(c);
    }

    @Transactional
    public Client update(Long id, CustomerRequest r) {
        Client c = get(id);
        if (r.customerCode() != null && !r.customerCode().isBlank()) {
            String code = r.customerCode().trim();
            if (!code.equalsIgnoreCase(c.getCustomerCode()) && clientRepo.existsByCustomerCodeIgnoreCase(code))
                throw new IllegalArgumentException("Customer code already in use: " + code);
            c.setCustomerCode(code);
        }
        apply(c, r);
        return clientRepo.save(c);
    }

    /** Removes the customer together with everything this module holds against them. */
    @Transactional
    public void delete(Long id) {
        Client c = get(id);
        communicationRepo.deleteAll(communicationRepo.findByClientIdOrderByCommunicatedOnDesc(id));
        returnRepo.deleteAll(returnRepo.findByClientIdOrderByReturnDateDesc(id));
        invoiceRepo.deleteAll(invoiceRepo.findByClientIdOrderByInvoiceDateDesc(id));
        orderRepo.deleteAll(orderRepo.findByClientIdOrderByOrderDateDesc(id));
        clientRepo.delete(c);
    }

    /** Customer profile: the record itself plus every history the page renders. */
    public CustomerProfileResponse profile(Long id) {
        Client c = get(id);
        List<CustomerOrder> orders = orderRepo.findByClientIdOrderByOrderDateDesc(id);
        List<CustomerInvoice> invoices = invoiceRepo.findByClientIdOrderByInvoiceDateDesc(id);
        List<ProductReturn> returns = returnRepo.findByClientIdOrderByReturnDateDesc(id);
        List<CustomerCommunication> comms = communicationRepo.findByClientIdOrderByCommunicatedOnDesc(id);
        return new CustomerProfileResponse(c, orders, invoices, returns, comms,
                feed(orders, invoices, returns, comms, 100));
    }

    private void apply(Client c, CustomerRequest r) {
        if (r.customerName() == null || r.customerName().isBlank())
            throw new IllegalArgumentException("Customer name is required");
        if (r.contactNo() == null || r.contactNo().isBlank())
            throw new IllegalArgumentException("Contact number is required");

        c.setCustomerName(r.customerName().trim());
        c.setCompany(r.company());
        c.setContactPerson(r.contactPerson());
        c.setContactNo(r.contactNo().trim());
        c.setMobile(r.mobile());
        c.setEmail(r.email());
        c.setAddress(r.address());
        c.setCity(r.city());
        c.setBillingAddress(r.billingAddress());
        c.setDeliveryAddress(r.deliveryAddress());
        // Customer type (Corporate/Individual) was removed from the screen.
        c.setPriority(parseCustomerPriority(r.priority()));
        c.setCustomerType(parse(CustomerType.class, r.customerType(), CustomerType.REGULAR, "customer type"));
        c.setTaxVatNo(r.taxVatNo());
        c.setNotes(r.notes());
        c.setAssignedOfficer(r.assignedOfficer());
        if (r.lastOrderDate() != null) c.setLastOrderDate(r.lastOrderDate());
        if (r.status() != null && !r.status().isBlank()) c.setStatus(r.status().trim());
    }

    private static boolean matches(Client c, String needle) {
        return contains(c.getCustomerName(), needle)
                || contains(c.getCompany(), needle)
                || contains(c.getContactPerson(), needle)
                || contains(c.getContactNo(), needle)
                || contains(c.getMobile(), needle)
                || contains(c.getEmail(), needle)
                || contains(c.getCustomerCode(), needle);
    }

    /* ==================== ORDERS ==================== */

    public List<CustomerOrder> orders(Long clientId) {
        return orderRepo.findByClientIdOrderByOrderDateDesc(clientId);
    }

    public List<CustomerOrder> allOrders() {
        return orderRepo.findAllByOrderByCreatedAtDesc();
    }

    public CustomerOrder getOrder(Long id) {
        return orderRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Order not found: " + id));
    }

    @Transactional
    public CustomerOrder createOrder(CustomerOrderRequest r) {
        CustomerOrder o = new CustomerOrder();
        o.setOrderNo(QuotationService.nextNo(orderRepo::existsByOrderNo, "ORD", orderRepo.count()));
        applyOrder(o, r);
        CustomerOrder saved = orderRepo.save(o);
        String details = orderDetails(saved);
        messages.notifyAccounts(saved.getOrderNo(),
                "New customer order " + saved.getOrderNo() + " — " + (saved.getClient() != null ? saved.getClient().getCustomerName() : ""),
                details);
        if (saved.getAssignedTo() != null)
            messages.notifyEmployee(saved.getAssignedTo(), "GENERAL", saved.getOrderNo(),
                    "Customer order " + saved.getOrderNo() + " assigned to you", details, null);
        return saved;
    }

    @Transactional
    public CustomerOrder updateOrder(Long id, CustomerOrderRequest r) {
        CustomerOrder o = getOrder(id);
        applyOrder(o, r);
        return orderRepo.save(o);
    }

    /** Invoices and returns raised against this order survive it, unlinked. */
    @Transactional
    public void deleteOrder(Long id) {
        CustomerOrder o = getOrder(id);
        for (CustomerInvoice i : invoiceRepo.findForOrder(id)) { i.setOrder(null); invoiceRepo.save(i); }
        for (ProductReturn p : returnRepo.findForOrder(id)) { p.setOrder(null); returnRepo.save(p); }
        orderRepo.delete(o);
    }

    private void applyOrder(CustomerOrder o, CustomerOrderRequest r) {
        Client c = requireClient(r.clientId());
        o.setClient(c);
        o.setOrderDate(r.orderDate());
        o.setStatus(parse(OrderStatus.class, r.status(), OrderStatus.NEW, "order status"));
        o.setDeliveryStatus(parse(OrderDeliveryStatus.class, r.deliveryStatus(),
                OrderDeliveryStatus.PENDING, "delivery status"));
        o.setAssignedTo(r.assignedEmployeeId() == null ? null
                : employeeRepo.findById(r.assignedEmployeeId())
                        .orElseThrow(() -> new IllegalArgumentException("Employee not found: " + r.assignedEmployeeId())));
        o.setQuotationNo(blank(r.quotationNo()));
        o.setExpectedDeliveryDate(r.expectedDeliveryDate());
        o.setWarranty(blank(r.warranty()));
        o.setAssignedJob(r.assignedJob() == null || r.assignedJob().isBlank() ? null
                : parse(AssignedJob.class, r.assignedJob(), null, "assigned job"));
        o.setNotes(r.notes());

        o.getLines().clear();
        if (r.lines() != null) {
            for (CustomerOrderRequest.LineReq l : r.lines()) {
                if (l.productName() == null || l.productName().isBlank()) continue;
                int qty = l.quantity() == null ? 1 : l.quantity();
                if (qty <= 0) throw new IllegalArgumentException("Quantity must be greater than zero");
                o.getLines().add(CustomerOrderLine.builder()
                        .productName(l.productName().trim())
                        .quantity(qty)
                        .remarks(l.remarks())
                        .warranty(l.warranty())
                        .build());
            }
        }

        // The customer list shows the newest order date, so keep it in step.
        if (o.getOrderDate() != null
                && (c.getLastOrderDate() == null || o.getOrderDate().isAfter(c.getLastOrderDate()))) {
            c.setLastOrderDate(o.getOrderDate());
            clientRepo.save(c);
        }
    }

    /* ==================== INVOICES ==================== */

    public List<CustomerInvoice> invoices(Long clientId) {
        return invoiceRepo.findByClientIdOrderByInvoiceDateDesc(clientId);
    }

    public List<CustomerInvoice> allInvoices() {
        return invoiceRepo.findAllByOrderByInvoiceDateDesc();
    }

    public CustomerInvoice getInvoice(Long id) {
        return invoiceRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found: " + id));
    }

    @Transactional
    public CustomerInvoice createInvoice(CustomerInvoiceRequest r) {
        CustomerInvoice i = new CustomerInvoice();
        i.setInvoiceNo(QuotationService.nextNo(invoiceRepo::existsByInvoiceNo, "INV", invoiceRepo.count()));
        applyInvoice(i, r);
        CustomerInvoice saved = invoiceRepo.save(i);
        messages.notifyAccounts(saved.getInvoiceNo(),
                "New invoice " + saved.getInvoiceNo() + " — " + (saved.getCustomerName() != null ? saved.getCustomerName() : ""),
                MessageService.lines(
                        "Invoice no", saved.getInvoiceNo(),
                        "Date", saved.getInvoiceDate(),
                        "Customer", saved.getCustomerName(),
                        "Order", saved.getOrderNo(),
                        "Status", saved.getStatus()));
        return saved;
    }

    @Transactional
    public CustomerInvoice updateInvoice(Long id, CustomerInvoiceRequest r) {
        CustomerInvoice i = getInvoice(id);
        applyInvoice(i, r);
        return invoiceRepo.save(i);
    }

    @Transactional
    public void deleteInvoice(Long id) { invoiceRepo.delete(getInvoice(id)); }

    private void applyInvoice(CustomerInvoice i, CustomerInvoiceRequest r) {
        i.setClient(requireClient(r.clientId()));
        i.setOrder(r.orderId() == null ? null : getOrder(r.orderId()));
        i.setInvoiceDate(r.invoiceDate() != null ? r.invoiceDate() : LocalDate.now());
        i.setStatus(parse(InvoiceStatus.class, r.status(), InvoiceStatus.DRAFT, "invoice status"));
        i.setDocumentUrl(r.documentUrl());
    }

    /* ==================== RETURNS ==================== */

    public List<ProductReturn> returns(Long clientId) {
        return returnRepo.findByClientIdOrderByReturnDateDesc(clientId);
    }

    /** Every return; q searches return no, product, serial, job no or customer. */
    public List<ProductReturn> allReturns(String q) {
        String needle = q == null ? "" : q.trim().toLowerCase();
        if (needle.isEmpty()) return returnRepo.findAllByOrderByCreatedAtDesc();

        List<ProductReturn> out = new ArrayList<>();
        for (ProductReturn p : returnRepo.findAllByOrderByCreatedAtDesc()) {
            if (contains(p.getReturnNo(), needle)
                    || contains(p.getProductName(), needle)
                    || contains(p.getSerial(), needle)
                    || contains(p.getRelatedJobNo(), needle)
                    || contains(nameOf(p.getClient()), needle)) out.add(p);
        }
        return out;
    }

    public ProductReturn getReturn(Long id) {
        return returnRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Return not found: " + id));
    }

    @Transactional
    public ProductReturn createReturn(ProductReturnRequest r) {
        return createReturns(r).get(0);
    }

    /**
     * Log a return. A serial list produces one row per serial — six serials are
     * six tracked units sharing a batch number — because a returned unit is
     * repaired, replaced and closed individually. Without serials it stays a
     * single row carrying the quantity.
     */
    @Transactional
    public List<ProductReturn> createReturns(ProductReturnRequest r) {
        List<String> serials = cleanSerials(r.serials());
        List<ProductReturn> saved = new ArrayList<>();

        if (serials.isEmpty()) {
            ProductReturn p = new ProductReturn();
            p.setReturnNo(QuotationService.nextNo(returnRepo::existsByReturnNo, "RET", returnRepo.count()));
            applyReturn(p, r);
            saved.add(returnRepo.save(p));
            return saved;
        }

        String batch = "RB-" + java.time.LocalDateTime.now()
                .format(java.time.format.DateTimeFormatter.ofPattern("yyMMddHHmmss"));

        for (String serial : serials) {
            ProductReturn p = new ProductReturn();
            p.setReturnNo(QuotationService.nextNo(returnRepo::existsByReturnNo, "RET", returnRepo.count()));
            applyReturn(p, r);
            p.setSerial(serial);
            p.setQuantity(1);          // one serial is one unit
            p.setBatchNo(batch);
            saved.add(returnRepo.save(p));
        }
        return saved;
    }

    /** Trimmed, blank-free and de-duplicated; null becomes an empty list. */
    private static List<String> cleanSerials(List<String> raw) {
        if (raw == null) return List.of();
        return raw.stream()
                .filter(java.util.Objects::nonNull)
                .map(String::trim)
                .filter(v -> !v.isEmpty())
                .distinct()
                .toList();
    }

    @Transactional
    public ProductReturn updateReturn(Long id, ProductReturnRequest r) {
        ProductReturn p = getReturn(id);
        applyReturn(p, r);
        return returnRepo.save(p);
    }

    @Transactional
    public void deleteReturn(Long id) { returnRepo.delete(getReturn(id)); }

    private void applyReturn(ProductReturn p, ProductReturnRequest r) {
        if (r.returnReason() == null || r.returnReason().isBlank())
            throw new IllegalArgumentException("A return reason is required");
        int qty = r.quantity() == null ? 1 : r.quantity();
        if (qty <= 0) throw new IllegalArgumentException("Quantity must be greater than zero");

        p.setClient(requireClient(r.clientId()));
        p.setOrder(r.orderId() == null ? null : getOrder(r.orderId()));
        p.setProductName(r.productName());
        List<String> list = cleanSerials(r.serials());
        p.setSerial(list.isEmpty() ? r.serial() : list.get(0));
        p.setQuantity(qty);
        p.setReturnReason(r.returnReason().trim());
        p.setReturnDate(r.returnDate() != null ? r.returnDate() : LocalDate.now());
        p.setProductCondition(parse(ProductCondition.class, r.productCondition(),
                ProductCondition.USED, "product condition"));
        p.setStatus(parse(ReturnStatus.class, r.status(), ReturnStatus.RECEIVED, "return status"));
        p.setReplacementStatus(parse(ReplacementStatus.class, r.replacementStatus(),
                ReplacementStatus.NOT_REQUIRED, "replacement status"));
        p.setRelatedJobNo(r.relatedJobNo());
    }

    /* ==================== COMMUNICATION ==================== */

    public List<CustomerCommunication> communications(Long clientId) {
        return communicationRepo.findByClientIdOrderByCommunicatedOnDesc(clientId);
    }

    @Transactional
    public CustomerCommunication createCommunication(CommunicationRequest r) {
        CustomerCommunication c = new CustomerCommunication();
        c.setClient(requireClient(r.clientId()));
        c.setType(parse(CommunicationType.class, r.type(), CommunicationType.NOTE, "communication type"));
        c.setSubject(r.subject());
        c.setDetails(r.details());
        c.setCommunicatedOn(r.communicatedOn() != null ? r.communicatedOn() : LocalDateTime.now());
        c.setHandledBy(r.handledBy());
        c.setFollowUpDate(r.followUpDate());
        return communicationRepo.save(c);
    }

    @Transactional
    public void deleteCommunication(Long id) {
        communicationRepo.delete(communicationRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Communication not found: " + id)));
    }

    /* ==================== REPORTS ==================== */

    /** Every Customer Management report in one payload. */
    public CustomerReportsResponse reports() {
        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate yearStart = today.withDayOfYear(1);

        List<Client> customers = clientRepo.findAllByOrderByIdDesc();
        List<Client> fresh = clientRepo
                .findByRegisteredDateGreaterThanEqualOrderByRegisteredDateDesc(monthStart.atStartOfDay());

        List<Client> active = new ArrayList<>(), inactive = new ArrayList<>(),
                     key = new ArrayList<>(), regular = new ArrayList<>();
        for (Client c : customers) {
            if ("Inactive".equalsIgnoreCase(c.getStatus())) inactive.add(c); else active.add(c);
            if (c.getCustomerType() == CustomerType.KEY) key.add(c); else regular.add(c);
        }

        List<CustomerOrder> orders = orderRepo.findAllByOrderByCreatedAtDesc();
        List<CustomerOrder> deliveries = new ArrayList<>();
        for (CustomerOrder o : orders)
            if (o.getDeliveryStatus() != OrderDeliveryStatus.PENDING) deliveries.add(o);

        List<ProductReturn> returns = returnRepo.findAllByOrderByCreatedAtDesc();

        return new CustomerReportsResponse(
                customers.size(),
                fresh.size(),
                active.size(),
                inactive.size(),
                key.size(),
                regular.size(),
                orders.size(),
                orderRepo.countByDeliveryStatus(OrderDeliveryStatus.DELIVERED),
                orderRepo.countByStatus(OrderStatus.CANCELLED),
                returns.size(),
                customers, fresh, active, inactive, key, regular,
                topCustomers(monthStart, monthStart.plusMonths(1).minusDays(1)),
                topCustomers(yearStart, yearStart.plusYears(1).minusDays(1)),
                orders, deliveries, returns);
    }

    /* ==================== HELPERS ==================== */

    private Client requireClient(Long clientId) {
        if (clientId == null) throw new IllegalArgumentException("Customer is required");
        return get(clientId);
    }

    private static <E extends Enum<E>> E parse(Class<E> type, String v, E fallback, String label) {
        if (v == null || v.isBlank()) return fallback;
        try {
            return Enum.valueOf(type, v.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid " + label + ": " + v);
        }
    }

    private static boolean contains(String value, String needle) {
        return value != null && value.toLowerCase().contains(needle);
    }

    private static String nameOf(Client c) { return c != null ? c.getCustomerName() : "-"; }

    private static String name(Enum<?> e) { return e != null ? e.name() : null; }

    private static String stamp(LocalDateTime at) { return at != null ? at.format(STAMP) : null; }

    private static String stamp(LocalDate at) { return at != null ? at.toString() : null; }

    /** "HIGH"/"MEDIUM"/"LOW" from the customer form, defaulting to MEDIUM. */
    private static Priority parseCustomerPriority(String v) {
        if (v == null || v.isBlank()) return Priority.MEDIUM;
        try { return Priority.valueOf(v.trim().toUpperCase()); }
        catch (IllegalArgumentException e) { return Priority.MEDIUM; }
    }

    /** Trim, and treat an empty box as "not set" rather than an empty string. */
    private static String blank(String v) { return v == null || v.isBlank() ? null : v.trim(); }

    /** The order brief that goes into notifications. */
    private static String orderDetails(CustomerOrder o) {
        String products = o.getLines() == null ? null : o.getLines().stream()
                .map(l -> l.getProductName() + " x " + l.getQuantity())
                .reduce((a, b) -> a + ", " + b).orElse(null);
        return MessageService.lines(
                "Order no", o.getOrderNo(),
                "Customer", o.getClient() != null ? o.getClient().getCustomerName() : null,
                "Order date", o.getOrderDate(),
                "Quotation", o.getQuotationNo(),
                "Products", products,
                "Expected delivery", o.getExpectedDeliveryDate(),
                "Assigned to", o.getAssignedTo() != null ? o.getAssignedTo().getFullName() : null,
                "Department", o.getAssignedJob(),
                "Notes", o.getNotes());
    }
}
