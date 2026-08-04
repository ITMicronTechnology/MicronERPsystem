package com.micron.backend.entity;

/**
 * Stock transaction types.
 * OPENING       - one-time opening balance (Phase 2 migration of legacy item quantities)
 * IN            - goods received (GRN will use this in Phase 3)
 * OUT           - goods issued (invoices will use this in Phase 4)
 * ADJUSTMENT    - signed correction (+/-) after a physical count
 * TRANSFER_IN / TRANSFER_OUT - movement between warehouses (always created as a pair)
 */
public enum TxnType { OPENING, IN, OUT, ADJUSTMENT, TRANSFER_IN, TRANSFER_OUT }
