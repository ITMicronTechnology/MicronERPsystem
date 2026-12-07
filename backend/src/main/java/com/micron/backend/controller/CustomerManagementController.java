package com.micron.backend.controller;

import com.micron.backend.dto.CmOverviewResponse;
<<<<<<< HEAD
import com.micron.backend.entity.Client;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import com.micron.backend.entity.DeliveryRecord;
import com.micron.backend.entity.DiagnosisRecord;
import com.micron.backend.entity.InstallationJobSheet;
import com.micron.backend.entity.IntakeRecord;
import com.micron.backend.service.CustomerManagementService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Customer Management department API.
 * Protected by SecurityConfig: /api/cm/** requires ROLE_ADMIN.
 */
@RestController
@RequestMapping("/api/cm")
@RequiredArgsConstructor
public class CustomerManagementController {

    private final CustomerManagementService service;

    /* ---------- Overview ---------- */
    @GetMapping("/overview")
    public CmOverviewResponse overview() { return service.overview(); }

<<<<<<< HEAD
    /**
     * Flat client list for the IT screens (returns, emergency jobs).
     * The full customer console lives under /api/admin/customers, which
     * IT_OFFICER cannot reach - this is the read-only lookup it needs.
     */
    @GetMapping("/clients")
    public List<Client> clients() { return service.clients(); }

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    /* ---------- 1. Product Intake ---------- */
    @GetMapping("/intakes")
    public List<IntakeRecord> allIntakes() { return service.allIntakes(); }

    @PostMapping("/intakes")
    public IntakeRecord createIntake(@RequestBody IntakeRecord r) { return service.createIntake(r); }

    @PutMapping("/intakes/{id}")
    public IntakeRecord updateIntake(@PathVariable Long id, @RequestBody IntakeRecord r) {
        return service.updateIntake(id, r);
    }

    @DeleteMapping("/intakes/{id}")
    public void deleteIntake(@PathVariable Long id) { service.deleteIntake(id); }

    /* ---------- 2. Diagnosis & Repair ---------- */
    @GetMapping("/diagnoses")
    public List<DiagnosisRecord> allDiagnoses() { return service.allDiagnoses(); }

    @PostMapping("/diagnoses")
    public DiagnosisRecord createDiagnosis(@RequestBody DiagnosisRecord r) { return service.createDiagnosis(r); }

    @PutMapping("/diagnoses/{id}")
    public DiagnosisRecord updateDiagnosis(@PathVariable Long id, @RequestBody DiagnosisRecord r) {
        return service.updateDiagnosis(id, r);
    }

    @DeleteMapping("/diagnoses/{id}")
    public void deleteDiagnosis(@PathVariable Long id) { service.deleteDiagnosis(id); }

    /* ---------- 3. Delivery & Acceptance ---------- */
    @GetMapping("/deliveries")
    public List<DeliveryRecord> allDeliveries() { return service.allDeliveries(); }

    @PostMapping("/deliveries")
    public DeliveryRecord createDelivery(@RequestBody DeliveryRecord r) { return service.createDelivery(r); }

    @PutMapping("/deliveries/{id}")
    public DeliveryRecord updateDelivery(@PathVariable Long id, @RequestBody DeliveryRecord r) {
        return service.updateDelivery(id, r);
    }

    @DeleteMapping("/deliveries/{id}")
    public void deleteDelivery(@PathVariable Long id) { service.deleteDelivery(id); }

    /* ---------- 4. Installation Job Sheets ---------- */
    @GetMapping("/installations")
    public List<InstallationJobSheet> allInstallations() { return service.allInstallations(); }

    @PostMapping("/installations")
    public InstallationJobSheet createInstallation(@RequestBody InstallationJobSheet r) {
        return service.createInstallation(r);
    }

    @PutMapping("/installations/{id}")
    public InstallationJobSheet updateInstallation(@PathVariable Long id, @RequestBody InstallationJobSheet r) {
        return service.updateInstallation(id, r);
    }

    @DeleteMapping("/installations/{id}")
    public void deleteInstallation(@PathVariable Long id) { service.deleteInstallation(id); }
}
