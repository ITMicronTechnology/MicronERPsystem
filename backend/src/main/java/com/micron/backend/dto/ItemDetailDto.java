package com.micron.backend.dto;

import com.micron.backend.entity.Item;
import java.util.List;

/**
 * Product page detail: warranty + product details, where it came from,
 * and completed repair history with the officer who completed each job.
 */
public record ItemDetailDto(
        Item item,
        String warrantySummary,
        List<RepairHistoryDto> repairHistory
) {}
