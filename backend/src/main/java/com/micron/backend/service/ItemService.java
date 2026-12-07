package com.micron.backend.service;

import com.micron.backend.dto.AddItemRequest;
import com.micron.backend.dto.ItemDetailDto;
import com.micron.backend.dto.RepairHistoryDto;
import com.micron.backend.entity.Item;
import com.micron.backend.entity.JobStatus;
import com.micron.backend.entity.SourceType;
<<<<<<< HEAD
import com.micron.backend.entity.WarehouseName;
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import com.micron.backend.dto.StockTxnRequest;
import com.micron.backend.repository.ItemRepository;
import com.micron.backend.repository.SupplierRepository;
import com.micron.backend.repository.SupportJobRepository;
import com.micron.backend.repository.TechnicalResponseRepository;
import com.micron.backend.repository.WarehouseRepository;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ItemService {

    private final ItemRepository itemRepo;
    private final SupplierRepository supplierRepo;
    private final SupportJobRepository jobRepo;
    private final TechnicalResponseRepository responseRepo;
    private final WarehouseRepository warehouseRepo;
    private final InventoryService inventoryService;

    /** Product search bar: serial, item name, invoice, customer/company/source, brand, model. */
    public List<Item> search(String q) {
        if (q == null || q.isBlank()) return itemRepo.findAll();
        return itemRepo.search(q.trim());
    }

    /**
     * Product detail: warranty details, product details, where it came from,
     * and if a repair was completed - which officer completed that job.
     */
    public ItemDetailDto detail(Long id) {
        Item item = itemRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Item not found: " + id));

        String warranty = (item.getWarrantyYears() == null ? 0 : item.getWarrantyYears())
                + " year(s) " +
                (item.getWarrantyMonths() == null ? 0 : item.getWarrantyMonths())
                + " month(s)";

        List<RepairHistoryDto> history = item.getSerial() == null ? List.of()
                : jobRepo.findBySerialIgnoreCaseAndStatus(item.getSerial(), JobStatus.COMPLETED)
                .stream()
                .map(job -> {
                    var resp = responseRepo.findByJobId(job.getId()).orElse(null);
                    return new RepairHistoryDto(
                            job.getJobNo(),
                            job.getReportedIssue(),
                            resp != null ? resp.getProblemFound() : null,
                            resp != null ? resp.getGivenSolution() : null,
                            job.getAssignedTo() != null ? job.getAssignedTo().getFullName() : null,
                            job.getCompletedAt());
                }).toList();

        return new ItemDetailDto(item, warranty, history);
    }

    /**
     * Add products with serials, qty and other details; invoice section can
     * be locked. Phase 2: the quantity is received through a stock IN
     * transaction into Main Store (system-controlled inventory), and the
     * serial (if provided) is registered as a SerialNumber.
     */
    @Transactional
    public Item add(AddItemRequest req) {
        Item.ItemBuilder builder = Item.builder()
                .category(req.category()).brand(req.brand()).name(req.name())
                .warrantyYears(req.warrantyYears()).warrantyMonths(req.warrantyMonths())
                .serial(req.serial()).emi(req.emi()).invoice(req.invoice())
                .modelNo(req.modelNo()).description(req.description())
                .productType(req.productType())
                .quantity(0)                       // stock arrives via the transaction below
                .sourceType(req.sourceType())
                .sourceName(req.sourceName())
                .invoiceLocked(Boolean.TRUE.equals(req.lockInvoice()));

        if (req.sourceType() == SourceType.SUPPLIER && req.supplierId() != null) {
            builder.supplier(supplierRepo.findById(req.supplierId())
                    .orElseThrow(() -> new IllegalArgumentException("Supplier not found")));
        }
        Item item = builder.build();
        item.setItemCode(inventoryService.generateItemCode());
        item = itemRepo.save(item);

        int qty = req.quantity() == null ? 1 : req.quantity();
        if (qty > 0) {
<<<<<<< HEAD
            Long mainId = warehouseRepo.findByWarehouseNameIgnoreCase(WarehouseName.HEAD_OFFICE)
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Head Office warehouse missing - restart the app to let the seeder create it"))
=======
            Long mainId = warehouseRepo.findByWarehouseNameIgnoreCase("Main Store")
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Main Store warehouse missing - restart the app to let the seeder create it"))
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                    .getId();
            var serials = (req.serial() == null || req.serial().isBlank())
                    ? null
                    : java.util.List.of(new StockTxnRequest.SerialEntry(req.serial().trim(), req.emi()));
            inventoryService.record(new StockTxnRequest(
                            item.getId(), mainId, "IN", qty,
                            req.invoice(), "Received via Product page", serials, null, null),
                    "product-page");
        }
        return itemRepo.save(item);
    }

    /**
     * Employee edit: update product details one by one from the Product page.
     * Invoice section is respected - if already locked, the invoice value is
     * left untouched regardless of what the request sends, unless the
     * request explicitly asks to lock it for the first time.
     */
    @Transactional
    public Item update(Long id, AddItemRequest req) {
        Item item = itemRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Item not found: " + id));

        item.setCategory(req.category());
        item.setBrand(req.brand());
        item.setName(req.name());
        item.setWarrantyYears(req.warrantyYears());
        item.setWarrantyMonths(req.warrantyMonths());
        item.setSerial(req.serial());
        item.setEmi(req.emi());
        if (!item.isInvoiceLocked()) item.setInvoice(req.invoice());   // invoice lock respected
        item.setModelNo(req.modelNo());
        item.setDescription(req.description());
        item.setProductType(req.productType());
        if (req.quantity() != null) item.setQuantity(req.quantity());
        item.setSourceType(req.sourceType());
        item.setSourceName(req.sourceName());
        if (Boolean.TRUE.equals(req.lockInvoice())) item.setInvoiceLocked(true);

        return itemRepo.save(item);
    }
}