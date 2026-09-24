package com.micron.backend.entity;

import java.util.List;

/**
 * The stores the company actually runs. Only these three exist, and
 * HEAD_OFFICE is the default the system posts to when no store was chosen.
 *
 * A legacy "Main Store" row from earlier phases is folded into HEAD_OFFICE by
 * the seeder rather than deleted, so existing stock rows and transactions keep
 * pointing at a valid warehouse.
 */
public final class WarehouseName {
    public static final String MAHARAGAMA  = "Maharagama";
    public static final String SEEDUWA     = "Seeduwa";
    public static final String HEAD_OFFICE = "Head Office";

    /** Legacy name replaced by HEAD_OFFICE. */
    public static final String LEGACY_MAIN_STORE = "Main Store";

    public static final List<String> ALL = List.of(MAHARAGAMA, SEEDUWA, HEAD_OFFICE);

    private WarehouseName() {}
}
