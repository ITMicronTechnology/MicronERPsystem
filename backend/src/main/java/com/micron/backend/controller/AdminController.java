package com.micron.backend.controller;

import com.micron.backend.dto.*;
import com.micron.backend.entity.Client;
import com.micron.backend.entity.Employee;
import com.micron.backend.entity.Item;
import com.micron.backend.entity.Supplier;
import com.micron.backend.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Admin portal API. Protected by SecurityConfig:
 * /api/admin/** requires ROLE_ADMIN.
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    /* ---------- Dashboard ---------- */
    @GetMapping("/dashboard")
    public AdminDashboardResponse dashboard() { return adminService.dashboard(); }

    /* ---------- Jobs (create + view all + edit + assign + delete) ---------- */
    @GetMapping("/jobs")
    public List<JobCardDto> allJobs() { return adminService.allJobs(); }

    @PostMapping("/jobs")
    public JobCardDto createJob(@RequestBody CreateJobRequest req) { return adminService.createJob(req); }

    @PutMapping("/jobs/{id}")
    public JobCardDto updateJob(@PathVariable Long id, @RequestBody CreateJobRequest req) {
        return adminService.updateJob(id, req);
    }

    @PutMapping("/jobs/{id}/assign/{employeeId}")
    public JobCardDto assign(@PathVariable Long id, @PathVariable Long employeeId) {
        return adminService.assignJob(id, employeeId);
    }

    @DeleteMapping("/jobs/{id}")
    public void deleteJob(@PathVariable Long id) { adminService.deleteJob(id); }

    /* ---------- Employees ---------- */
    @GetMapping("/employees")
    public List<Employee> allEmployees() { return adminService.allEmployees(); }

    @PostMapping("/employees")
    public Employee createEmployee(@RequestBody EmployeeRequest req) { return adminService.createEmployee(req); }

    @PutMapping("/employees/{id}")
    public Employee updateEmployee(@PathVariable Long id, @RequestBody EmployeeRequest req) {
        return adminService.updateEmployee(id, req);
    }

    @DeleteMapping("/employees/{id}")
    public void deleteEmployee(@PathVariable Long id) { adminService.deleteEmployee(id); }

    /* ---------- Customers ---------- */
    @GetMapping("/customers")
    public List<Client> allCustomers() { return adminService.allCustomers(); }

    @PostMapping("/customers")
    public Client createCustomer(@RequestBody Client c) { return adminService.createCustomer(c); }

    @PutMapping("/customers/{id}")
    public Client updateCustomer(@PathVariable Long id, @RequestBody Client c) {
        return adminService.updateCustomer(id, c);
    }

    @DeleteMapping("/customers/{id}")
    public void deleteCustomer(@PathVariable Long id) { adminService.deleteCustomer(id); }

    /* ---------- Suppliers ---------- */
    @GetMapping("/suppliers")
    public List<Supplier> allSuppliers() { return adminService.allSuppliers(); }

    @PostMapping("/suppliers")
    public Supplier createSupplier(@RequestBody Supplier s) { return adminService.createSupplier(s); }

    @PutMapping("/suppliers/{id}")
    public Supplier updateSupplier(@PathVariable Long id, @RequestBody Supplier s) {
        return adminService.updateSupplier(id, s);
    }

    @DeleteMapping("/suppliers/{id}")
    public void deleteSupplier(@PathVariable Long id) { adminService.deleteSupplier(id); }

    /* ---------- Items (create/search stay on /api/items) ---------- */
    @PutMapping("/items/{id}")
    public Item updateItem(@PathVariable Long id, @RequestBody AddItemRequest req) {
        return adminService.updateItem(id, req);
    }

    @DeleteMapping("/items/{id}")
    public void deleteItem(@PathVariable Long id) { adminService.deleteItem(id); }
}
