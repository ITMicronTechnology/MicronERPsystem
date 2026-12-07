package com.micron.backend.controller;

<<<<<<< HEAD
import com.micron.backend.dto.AddItemRequest;
import com.micron.backend.dto.AdminDashboardResponse;
import com.micron.backend.dto.CreateJobRequest;
import com.micron.backend.dto.EmployeeRequest;
import com.micron.backend.dto.JobCardDto;
=======
import com.micron.backend.dto.*;
import com.micron.backend.entity.Client;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import com.micron.backend.entity.Employee;
import com.micron.backend.entity.Item;
import com.micron.backend.entity.Supplier;
import com.micron.backend.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
<<<<<<< HEAD
 * Admin Portal API
 *
 * Base URL:
 * /api/admin
 *
 * Customer management is handled separately by:
 * AdminCustomerController
 *
 * Security:
 * /api/admin/** requires the appropriate admin role
 * according to SecurityConfig.
=======
 * Admin portal API. Protected by SecurityConfig:
 * /api/admin/** requires ROLE_ADMIN.
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

<<<<<<< HEAD

    /* =========================================================
       DASHBOARD
       ========================================================= */

    /**
     * @param period WEEK, MONTH (default), YEAR or ALL — scopes the
     *               per-employee performance figures. Unknown values fall back
     *               to ALL rather than failing, so an old client keeps working.
     */
    @GetMapping("/dashboard")
    public AdminDashboardResponse dashboard(
            @RequestParam(required = false, defaultValue = "MONTH") String period) {
        return adminService.dashboard(period);
    }


    /* =========================================================
       JOBS
       ========================================================= */

    @GetMapping("/jobs")
    public List<JobCardDto> allJobs() {
        return adminService.allJobs();
    }

    @PostMapping("/jobs")
    public JobCardDto createJob(
            @RequestBody CreateJobRequest req) {

        return adminService.createJob(req);
    }

    @PutMapping("/jobs/{id}")
    public JobCardDto updateJob(
            @PathVariable Long id,
            @RequestBody CreateJobRequest req) {

=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        return adminService.updateJob(id, req);
    }

    @PutMapping("/jobs/{id}/assign/{employeeId}")
<<<<<<< HEAD
    public JobCardDto assignJob(
            @PathVariable Long id,
            @PathVariable Long employeeId) {

=======
    public JobCardDto assign(@PathVariable Long id, @PathVariable Long employeeId) {
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        return adminService.assignJob(id, employeeId);
    }

    @DeleteMapping("/jobs/{id}")
<<<<<<< HEAD
    public void deleteJob(
            @PathVariable Long id) {

        adminService.deleteJob(id);
    }


    /* =========================================================
       EMPLOYEES
       ========================================================= */

    @GetMapping("/employees")
    public List<Employee> allEmployees() {
        return adminService.allEmployees();
    }

    @PostMapping("/employees")
    public Employee createEmployee(
            @RequestBody EmployeeRequest req) {

        return adminService.createEmployee(req);
    }

    @PutMapping("/employees/{id}")
    public Employee updateEmployee(
            @PathVariable Long id,
            @RequestBody EmployeeRequest req) {

=======
    public void deleteJob(@PathVariable Long id) { adminService.deleteJob(id); }

    /* ---------- Employees ---------- */
    @GetMapping("/employees")
    public List<Employee> allEmployees() { return adminService.allEmployees(); }

    @PostMapping("/employees")
    public Employee createEmployee(@RequestBody EmployeeRequest req) { return adminService.createEmployee(req); }

    @PutMapping("/employees/{id}")
    public Employee updateEmployee(@PathVariable Long id, @RequestBody EmployeeRequest req) {
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        return adminService.updateEmployee(id, req);
    }

    @DeleteMapping("/employees/{id}")
<<<<<<< HEAD
    public void deleteEmployee(
            @PathVariable Long id) {

        adminService.deleteEmployee(id);
    }


    /* =========================================================
       SUPPLIERS
       ========================================================= */

    @GetMapping("/suppliers")
    public List<Supplier> allSuppliers() {
        return adminService.allSuppliers();
    }

    @PostMapping("/suppliers")
    public Supplier createSupplier(
            @RequestBody Supplier supplier) {

        return adminService.createSupplier(supplier);
    }

    @PutMapping("/suppliers/{id}")
    public Supplier updateSupplier(
            @PathVariable Long id,
            @RequestBody Supplier supplier) {

        return adminService.updateSupplier(id, supplier);
    }

    @DeleteMapping("/suppliers/{id}")
    public void deleteSupplier(
            @PathVariable Long id) {

        adminService.deleteSupplier(id);
    }


    /* =========================================================
       ITEMS
       ========================================================= */

    @PutMapping("/items/{id}")
    public Item updateItem(
            @PathVariable Long id,
            @RequestBody AddItemRequest req) {

=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        return adminService.updateItem(id, req);
    }

    @DeleteMapping("/items/{id}")
<<<<<<< HEAD
    public void deleteItem(
            @PathVariable Long id) {

        adminService.deleteItem(id);
    }
}
=======
    public void deleteItem(@PathVariable Long id) { adminService.deleteItem(id); }
}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
