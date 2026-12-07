package com.micron.backend.service;

import com.micron.backend.dto.CmOverviewResponse;
import com.micron.backend.entity.*;
import com.micron.backend.repository.*;
import lombok.RequiredArgsConstructor;
<<<<<<< HEAD
import org.springframework.data.domain.Sort;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CustomerManagementService {

    private final IntakeRecordRepository intakeRepo;
    private final DiagnosisRecordRepository diagnosisRepo;
    private final DeliveryRecordRepository deliveryRepo;
    private final InstallationJobSheetRepository installRepo;
<<<<<<< HEAD
    private final ClientRepository clientRepo;

    /** Flat client list for the IT screens (returns, emergency jobs). */
    public List<Client> clients() {
        return clientRepo.findAll(Sort.by("customerName"));
    }
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

    /* ==================== Overview ==================== */

    public CmOverviewResponse overview() {
        List<IntakeRecord> recent = intakeRepo.findAllByOrderByCreatedAtDesc()
                .stream().limit(10).toList();
        return new CmOverviewResponse(
                intakeRepo.count(),
                intakeRepo.countByStage(IntakeStage.INTAKE),
                intakeRepo.countByStage(IntakeStage.DIAGNOSIS),
                intakeRepo.countByStage(IntakeStage.REPAIR),
                intakeRepo.countByStage(IntakeStage.READY),
                intakeRepo.countByStage(IntakeStage.DELIVERED),
                diagnosisRepo.count(),
                deliveryRepo.count(),
                installRepo.count(),
                recent);
    }

    /* ==================== Job number generator (shared CM- series) ==================== */

    private String nextJobNo() {
        long n = intakeRepo.count() + installRepo.count() + 1;
        String jobNo;
        do {
            jobNo = String.format("CM-%04d", n++);
        } while (intakeRepo.existsByJobNo(jobNo) || installRepo.existsByJobNo(jobNo));
        return jobNo;
    }

    /* ==================== 1. Product Intake ==================== */

    public List<IntakeRecord> allIntakes() { return intakeRepo.findAllByOrderByCreatedAtDesc(); }

<<<<<<< HEAD
    @Transactional
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    public IntakeRecord createIntake(IntakeRecord r) {
        r.setId(null);
        if (r.getJobNo() == null || r.getJobNo().isBlank()) r.setJobNo(nextJobNo());
        else if (intakeRepo.existsByJobNo(r.getJobNo()))
            throw new IllegalArgumentException("Job number already exists: " + r.getJobNo());
        if (r.getStage() == null) r.setStage(IntakeStage.INTAKE);
<<<<<<< HEAD
        syncFirstItem(r);
        return intakeRepo.save(r);
    }

    @Transactional
=======
        return intakeRepo.save(r);
    }

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    public IntakeRecord updateIntake(Long id, IntakeRecord r) {
        IntakeRecord cur = intakeRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Intake not found: " + id));
        r.setId(cur.getId());
        r.setJobNo(cur.getJobNo());               // job number never changes after creation
        r.setCreatedAt(cur.getCreatedAt());
        if (r.getStage() == null) r.setStage(cur.getStage());
<<<<<<< HEAD
        syncFirstItem(r);

        /* Replace the lines rather than merging them: orphanRemoval needs the
           existing collection emptied first, or Hibernate keeps the old rows. */
        cur.getItems().clear();
        if (r.getItems() != null) {
            for (IntakeItem i : r.getItems()) { i.setId(null); cur.getItems().add(i); }
        }
        r.setItems(cur.getItems());
        return intakeRepo.save(r);
    }

    /**
     * The single product columns predate the item list and are still read by
     * the diagnosis and delivery forms, so the first line is mirrored into
     * them. Nothing downstream has to know the list exists.
     */
    private static void syncFirstItem(IntakeRecord r) {
        if (r.getItems() == null || r.getItems().isEmpty()) return;
        IntakeItem first = r.getItems().get(0);
        if (isBlank(r.getBrandModel())) r.setBrandModel(first.getItemName());
        if (isBlank(r.getWarranty())) r.setWarranty(first.getWarranty());
    }

    private static boolean isBlank(String v) { return v == null || v.isBlank(); }

=======
        return intakeRepo.save(r);
    }

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    public void deleteIntake(Long id) { intakeRepo.deleteById(id); }

    /* ==================== 2. Diagnosis & Repair ==================== */

    public List<DiagnosisRecord> allDiagnoses() { return diagnosisRepo.findAllByOrderByCreatedAtDesc(); }

    @Transactional
    public DiagnosisRecord createDiagnosis(DiagnosisRecord r) {
        r.setId(null);
        DiagnosisRecord saved = diagnosisRepo.save(r);
        advanceStageFromDiagnosis(saved);
        return saved;
    }

    @Transactional
    public DiagnosisRecord updateDiagnosis(Long id, DiagnosisRecord r) {
        DiagnosisRecord cur = diagnosisRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Diagnosis record not found: " + id));
        r.setId(cur.getId());
        r.setCreatedAt(cur.getCreatedAt());
        DiagnosisRecord saved = diagnosisRepo.save(r);
        advanceStageFromDiagnosis(saved);
        return saved;
    }

    public void deleteDiagnosis(Long id) { diagnosisRepo.deleteById(id); }

    /** Move the linked intake along the pipeline based on this record's state. */
    private void advanceStageFromDiagnosis(DiagnosisRecord d) {
        intakeRepo.findByJobNoIgnoreCase(d.getJobNo()).ifPresent(intake -> {
            if (intake.getStage() == IntakeStage.DELIVERED) return;  // never move backwards
            boolean qcPassed = Boolean.TRUE.equals(d.getQcDiagnostics())
                            && Boolean.TRUE.equals(d.getQcInspection());
            boolean repairStarted = (d.getWorkPerformed() != null && !d.getWorkPerformed().isBlank())
                            || Boolean.TRUE.equals(d.getCustomerApproved());
            intake.setStage(qcPassed ? IntakeStage.READY
                          : repairStarted ? IntakeStage.REPAIR
                          : IntakeStage.DIAGNOSIS);
            intakeRepo.save(intake);
        });
    }

    /* ==================== 3. Delivery & Acceptance ==================== */

    public List<DeliveryRecord> allDeliveries() { return deliveryRepo.findAllByOrderByCreatedAtDesc(); }

    @Transactional
    public DeliveryRecord createDelivery(DeliveryRecord r) {
        r.setId(null);
        DeliveryRecord saved = deliveryRepo.save(r);
        markDelivered(saved.getJobNo());
        return saved;
    }

    @Transactional
    public DeliveryRecord updateDelivery(Long id, DeliveryRecord r) {
        DeliveryRecord cur = deliveryRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Delivery record not found: " + id));
        r.setId(cur.getId());
        r.setCreatedAt(cur.getCreatedAt());
        DeliveryRecord saved = deliveryRepo.save(r);
        markDelivered(saved.getJobNo());
        return saved;
    }

    public void deleteDelivery(Long id) { deliveryRepo.deleteById(id); }

    private void markDelivered(String jobNo) {
        intakeRepo.findByJobNoIgnoreCase(jobNo).ifPresent(intake -> {
            intake.setStage(IntakeStage.DELIVERED);
            intakeRepo.save(intake);
        });
    }

    /* ==================== 4. Installation Job Sheets ==================== */

    public List<InstallationJobSheet> allInstallations() { return installRepo.findAllByOrderByCreatedAtDesc(); }

    public InstallationJobSheet createInstallation(InstallationJobSheet r) {
        r.setId(null);
        if (r.getJobNo() == null || r.getJobNo().isBlank()) r.setJobNo(nextJobNo());
        else if (installRepo.existsByJobNo(r.getJobNo()))
            throw new IllegalArgumentException("Job number already exists: " + r.getJobNo());
        return installRepo.save(r);
    }

    public InstallationJobSheet updateInstallation(Long id, InstallationJobSheet r) {
        InstallationJobSheet cur = installRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Job sheet not found: " + id));
        r.setId(cur.getId());
        r.setJobNo(cur.getJobNo());
        r.setCreatedAt(cur.getCreatedAt());
        return installRepo.save(r);
    }

    public void deleteInstallation(Long id) { installRepo.deleteById(id); }
}
