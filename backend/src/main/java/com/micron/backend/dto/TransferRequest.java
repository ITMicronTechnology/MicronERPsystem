package com.micron.backend.dto;

import java.util.List;

/** Move stock (and optionally specific serials) between two warehouses. */
public record TransferRequest(
        Long itemId,
        Long fromWarehouseId,
        Long toWarehouseId,
        Integer quantity,
        String remarks,
        List<String> serialNos
) {}
