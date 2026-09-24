package com.micron.backend.dto;

import java.math.BigDecimal;

/** Sales dashboard rollup. */
public record CommercialSummaryResponse(
        long promiseCount, long keyCustomerCount, long emailPostCount,
        long openTenders, long wonTenders, long lostTenders,
        long activeBonds, BigDecimal activeBondValue,
        long poPending, long poDelivered,
        long commissionsPending, BigDecimal commissionsPendingValue
) {}
