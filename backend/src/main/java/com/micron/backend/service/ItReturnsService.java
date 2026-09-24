package com.micron.backend.service;

import com.micron.backend.dto.ProductReturnRequest;
import com.micron.backend.dto.RepairHistoryDto;
import com.micron.backend.dto.ReturnDetailResponse;
import com.micron.backend.entity.Client;
import com.micron.backend.entity.JobStatus;
import com.micron.backend.entity.ProductReturn;
import com.micron.backend.entity.SupportJob;
import com.micron.backend.entity.TechnicalResponse;
import com.micron.backend.repository.SupportJobRepository;
import com.micron.backend.repository.TechnicalResponseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/**
 * Returns, as the IT portal sees them.
 *
 * Reuses the Customer Management return register rather than keeping a second
 * copy, and adds the repair history for the returned unit - matched on serial
 * number first, then on the related job number.
 */
@Service
@RequiredArgsConstructor
public class ItReturnsService {

    private final AdminCustomerService customerService;
    private final SupportJobRepository jobRepo;
    private final TechnicalResponseRepository responseRepo;

    /** All returns, newest first; q searches return no, product, serial, job no and customer. */
    public List<ProductReturn> list(String q) {
        return customerService.allReturns(q);
    }

    /** One return plus its customer details and the unit's repair history. */
    public ReturnDetailResponse detail(Long id) {
        ProductReturn r = customerService.getReturn(id);
        Client c = r.getClient();
        return new ReturnDetailResponse(
                r,
                c != null ? c.getCustomerName() : null,
                c != null ? c.getCompany() : null,
                c != null ? c.getContactNo() : null,
                repairHistory(r));
    }

    @Transactional
    public ProductReturn create(ProductReturnRequest r) { return customerService.createReturn(r); }

    @Transactional
    public ProductReturn update(Long id, ProductReturnRequest r) { return customerService.updateReturn(id, r); }

    /* ==================== HELPERS ==================== */

    /** Completed repairs on this unit: by serial when there is one, else by job no. */
    private List<RepairHistoryDto> repairHistory(ProductReturn r) {
        List<SupportJob> jobs = new ArrayList<>();

        if (r.getSerial() != null && !r.getSerial().isBlank()) {
            jobs.addAll(jobRepo.findBySerialIgnoreCaseAndStatus(r.getSerial().trim(), JobStatus.COMPLETED));
        }
        if (jobs.isEmpty() && r.getRelatedJobNo() != null && !r.getRelatedJobNo().isBlank()) {
            String wanted = r.getRelatedJobNo().trim();
            for (SupportJob j : jobRepo.findAllByOrderByCreatedAtDesc()) {
                if (wanted.equalsIgnoreCase(j.getJobNo())) jobs.add(j);
            }
        }

        List<RepairHistoryDto> history = new ArrayList<>();
        for (SupportJob j : jobs) {
            TechnicalResponse resp = responseRepo.findByJobId(j.getId()).orElse(null);
            history.add(new RepairHistoryDto(
                    j.getJobNo(),
                    j.getReportedIssue(),
                    resp != null ? resp.getProblemFound() : null,
                    resp != null ? resp.getGivenSolution() : null,
                    j.getAssignedTo() != null ? j.getAssignedTo().getFullName() : null,
                    j.getCompletedAt()));
        }
        return history;
    }
}
