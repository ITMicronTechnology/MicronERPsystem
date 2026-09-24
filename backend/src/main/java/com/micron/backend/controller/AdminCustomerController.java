package com.micron.backend.controller;

import com.micron.backend.dto.*;
import com.micron.backend.entity.Client;
import com.micron.backend.entity.CustomerCommunication;
import com.micron.backend.entity.CustomerInvoice;
import com.micron.backend.entity.CustomerOrder;
import com.micron.backend.entity.ProductReturn;
import com.micron.backend.service.AdminCustomerService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Customer Management. Sits under /api/admin so SecurityConfig's existing rule
 * limits the whole module to SYSTEM_ADMIN and ADMIN.
 */
@RestController
@RequestMapping("/api/admin/customers")
@RequiredArgsConstructor
public class AdminCustomerController {

    private final AdminCustomerService service;

    /* ---------- dashboard ---------- */

    @GetMapping("/dashboard")
    public CustomerDashboardResponse dashboard() { return service.dashboard(); }

    /* ---------- customer register ---------- */

    /** q searches name, company, contact person, phone, email or code; type / status filter. */
    @GetMapping
    public List<Client> list(@RequestParam(required = false) String q,
                             @RequestParam(required = false) String type,
                             @RequestParam(required = false) String status) {
        return service.list(q, type, status);
    }

    @GetMapping("/{id}")
    public Client get(@PathVariable Long id) { return service.get(id); }

    @PostMapping
    public Client create(@RequestBody CustomerRequest r) { return service.create(r); }

    @PutMapping("/{id}")
    public Client update(@PathVariable Long id, @RequestBody CustomerRequest r) { return service.update(id, r); }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) { service.delete(id); }

    /** Customer profile: the record plus order, invoice, return and contact history. */
    @GetMapping("/{id}/profile")
    public CustomerProfileResponse profile(@PathVariable Long id) { return service.profile(id); }

    /* ---------- orders ---------- */

    @GetMapping("/{id}/orders")
    public List<CustomerOrder> orders(@PathVariable Long id) { return service.orders(id); }

    @GetMapping("/orders")
    public List<CustomerOrder> allOrders() { return service.allOrders(); }

    @PostMapping("/orders")
    public CustomerOrder createOrder(@RequestBody CustomerOrderRequest r) { return service.createOrder(r); }

    @PutMapping("/orders/{id}")
    public CustomerOrder updateOrder(@PathVariable Long id, @RequestBody CustomerOrderRequest r) {
        return service.updateOrder(id, r);
    }

    @DeleteMapping("/orders/{id}")
    public void deleteOrder(@PathVariable Long id) { service.deleteOrder(id); }

    /* ---------- invoice references ---------- */

    @GetMapping("/{id}/invoices")
    public List<CustomerInvoice> invoices(@PathVariable Long id) { return service.invoices(id); }

    @GetMapping("/invoices")
    public List<CustomerInvoice> allInvoices() { return service.allInvoices(); }

    @PostMapping("/invoices")
    public CustomerInvoice createInvoice(@RequestBody CustomerInvoiceRequest r) { return service.createInvoice(r); }

    @PutMapping("/invoices/{id}")
    public CustomerInvoice updateInvoice(@PathVariable Long id, @RequestBody CustomerInvoiceRequest r) {
        return service.updateInvoice(id, r);
    }

    @DeleteMapping("/invoices/{id}")
    public void deleteInvoice(@PathVariable Long id) { service.deleteInvoice(id); }

    /* ---------- returns ---------- */

    @GetMapping("/{id}/returns")
    public List<ProductReturn> returns(@PathVariable Long id) { return service.returns(id); }

    /** q searches return no, product, serial, related job no or customer. */
    @GetMapping("/returns")
    public List<ProductReturn> allReturns(@RequestParam(required = false) String q) { return service.allReturns(q); }

    /**
     * Returns EVERY row created — a serial list of six comes back as six rows,
     * so the page can say how many units were logged.
     */
    @PostMapping("/returns")
    public List<ProductReturn> createReturn(@RequestBody ProductReturnRequest r) {
        return service.createReturns(r);
    }

    @PutMapping("/returns/{id}")
    public ProductReturn updateReturn(@PathVariable Long id, @RequestBody ProductReturnRequest r) {
        return service.updateReturn(id, r);
    }

    @DeleteMapping("/returns/{id}")
    public void deleteReturn(@PathVariable Long id) { service.deleteReturn(id); }

    /* ---------- communication ---------- */

    @GetMapping("/{id}/communications")
    public List<CustomerCommunication> communications(@PathVariable Long id) { return service.communications(id); }

    @PostMapping("/communications")
    public CustomerCommunication createCommunication(@RequestBody CommunicationRequest r) {
        return service.createCommunication(r);
    }

    @DeleteMapping("/communications/{id}")
    public void deleteCommunication(@PathVariable Long id) { service.deleteCommunication(id); }

    /* ---------- reports ---------- */

    @GetMapping("/reports")
    public CustomerReportsResponse reports() { return service.reports(); }
}
