package com.micron.backend.dto;

import com.micron.backend.entity.ProductReturn;

import java.util.List;

/**
 * A returned item together with everything the IT desk needs to judge it:
 * which customer sent it back and why, and what has been repaired on that unit
 * before.
 */
public record ReturnDetailResponse(
        ProductReturn productReturn,
        String customerName,
        String company,
        String contactNo,
        List<RepairHistoryDto> repairHistory
) {}
