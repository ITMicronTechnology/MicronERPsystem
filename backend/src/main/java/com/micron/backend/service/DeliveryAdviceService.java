package com.micron.backend.service;

import com.micron.backend.dto.DeliveryAdviceDto;
import com.micron.backend.dto.DeliveryAdviceLineRequest;
import com.micron.backend.dto.DeliveryAdviceRequest;
import com.micron.backend.entity.DeliveryAdvice;
import com.micron.backend.entity.DeliveryAdviceLine;
import com.micron.backend.entity.DeliveryStatus;
import com.micron.backend.entity.Warehouse;
import com.micron.backend.repository.DeliveryAdviceRepository;
import com.micron.backend.repository.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DeliveryAdviceService {

    private final DeliveryAdviceRepository repo;
    private final WarehouseRepository warehouseRepo;

    @Transactional(readOnly = true)
    public List<DeliveryAdviceDto> all() {
        return repo.findAllWithLinesOrderByCreatedAtDesc()
                .stream().map(DeliveryAdviceDto::of).toList();
    }

    @Transactional(readOnly = true)
    public DeliveryAdviceDto getOne(Long id) {
        DeliveryAdvice a = repo.findByIdWithLines(id)
                .orElseThrow(() -> new IllegalArgumentException("Delivery advice not found: " + id));
        return DeliveryAdviceDto.of(a);
    }

    @Transactional
    public DeliveryAdviceDto create(DeliveryAdviceRequest r) {
        DeliveryAdvice a = new DeliveryAdvice();
        a.setAdviceNo(nextAdviceNo());
        apply(a, r);
        return DeliveryAdviceDto.of(repo.save(a));
    }

    @Transactional
    public DeliveryAdviceDto update(Long id, DeliveryAdviceRequest r) {
        DeliveryAdvice a = repo.findByIdWithLines(id)
                .orElseThrow(() -> new IllegalArgumentException("Delivery advice not found: " + id));
        apply(a, r);
        return DeliveryAdviceDto.of(repo.save(a));
    }

    @Transactional
    public void delete(Long id) {
        DeliveryAdvice a = repo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Delivery advice not found: " + id));
        repo.delete(a);
    }

    /* ---------- helpers ---------- */

    private void apply(DeliveryAdvice a, DeliveryAdviceRequest r) {
        if (r.deliveryDate() != null)  a.setDeliveryDate(r.deliveryDate());
        if (r.customerName() != null)  a.setCustomerName(r.customerName().trim());
        if (r.address() != null)       a.setAddress(r.address());
        if (r.contactNo() != null)     a.setContactNo(r.contactNo());
        if (r.reference() != null)     a.setReference(r.reference());
        if (r.vehicleNo() != null)     a.setVehicleNo(r.vehicleNo());
        if (r.driverName() != null)    a.setDriverName(r.driverName());
        if (r.preparedBy() != null)    a.setPreparedBy(r.preparedBy());
        if (r.remarks() != null)       a.setRemarks(r.remarks());

        if (r.warehouseId() != null) {
            Warehouse w = warehouseRepo.findById(r.warehouseId())
                    .orElseThrow(() -> new IllegalArgumentException("Warehouse not found: " + r.warehouseId()));
            a.setWarehouse(w);
        }

        if (r.status() != null) {
            try {
                a.setStatus(DeliveryStatus.valueOf(r.status().trim().toUpperCase()));
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Invalid delivery status: " + r.status());
            }
        }

        if (r.lines() != null) mergeLines(a, r.lines());
    }

    /**
     * Reconciles the incoming line list against the existing managed
     * collection in place (rather than replacing it), so orphanRemoval
     * correctly deletes lines the caller dropped and cascade-persists new ones.
     */
    private void mergeLines(DeliveryAdvice a, List<DeliveryAdviceLineRequest> incoming) {
        Map<Long, DeliveryAdviceLine> existingById = new HashMap<>();
        for (DeliveryAdviceLine l : a.getLines()) {
            if (l.getId() != null) existingById.put(l.getId(), l);
        }

        List<DeliveryAdviceLine> result = new ArrayList<>();
        for (DeliveryAdviceLineRequest lr : incoming) {
            DeliveryAdviceLine line = lr.id() != null ? existingById.remove(lr.id()) : null;
            if (line == null) line = new DeliveryAdviceLine();

            if (lr.itemCode() != null)    line.setItemCode(lr.itemCode());
            if (lr.description() != null) line.setDescription(lr.description());
            if (lr.serialNo() != null)    line.setSerialNo(lr.serialNo());
            if (lr.quantity() != null)    line.setQuantity(lr.quantity());
            if (lr.warranty() != null)    line.setWarranty(lr.warranty());
            if (lr.remarks() != null)     line.setRemarks(lr.remarks());

            result.add(line);
        }

        a.getLines().clear();
        a.getLines().addAll(result);
        // any entries left in existingById were dropped by the caller and
        // will be deleted by orphanRemoval = true on the next flush
    }

    private String nextAdviceNo() {
        long count = repo.count();
        String candidate;
        do {
            count++;
            candidate = "DA-" + String.format("%05d", count);
        } while (repo.existsByAdviceNo(candidate));
        return candidate;
    }
}