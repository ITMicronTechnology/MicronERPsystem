package com.micron.backend.controller;

import com.micron.backend.dto.AddItemRequest;
import com.micron.backend.dto.AdminDashboardResponse;
import com.micron.backend.dto.CreateJobRequest;
import com.micron.backend.dto.EmployeeRequest;
import com.micron.backend.dto.JobCardDto;
import com.micron.backend.entity.Employee;
import com.micron.backend.entity.Item;
import com.micron.backend.entity.Supplier;
import com.micron.backend.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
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
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;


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

        return adminService.updateJob(id, req);
    }

    @PutMapping("/jobs/{id}/assign/{employeeId}")
    public JobCardDto assignJob(
            @PathVariable Long id,
            @PathVariable Long employeeId) {

        return adminService.assignJob(id, employeeId);
    }

    @DeleteMapping("/jobs/{id}")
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

        return adminService.updateEmployee(id, req);
    }

    @DeleteMapping("/employees/{id}")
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

        return adminService.updateItem(id, req);
    }

    @DeleteMapping("/items/{id}")
    public void deleteItem(
            @PathVariable Long id) {

        adminService.deleteItem(id);
    }
}