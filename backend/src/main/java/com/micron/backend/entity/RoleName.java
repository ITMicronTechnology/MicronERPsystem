package com.micron.backend.entity;

/**
 * Well-known role names used in security rules. The roles table is the
 * source of truth (admins can add more), but these constants let the code
 * refer to the built-in ones without magic strings.
 */
public final class RoleName {
    public static final String SYSTEM_ADMIN      = "SYSTEM_ADMIN";
    public static final String ADMIN             = "ADMIN";
    public static final String IT_OFFICER        = "IT_OFFICER";
<<<<<<< HEAD
    /** Runs the IT department: assigns and reviews IT jobs, watches IT user activity. */
    public static final String IT_ADMIN          = "IT_ADMIN";
    public static final String SALES_OFFICER     = "SALES_OFFICER";
    public static final String ACCOUNTS_OFFICER  = "ACCOUNTS_OFFICER";
    public static final String PROCUREMENT_OFFICER = "PROCUREMENT_OFFICER";
    /** Delivery officer - runs the Logistics portal (jobs, mileage, delivery advice). */
    public static final String LOGISTICS_OFFICER = "LOGISTICS_OFFICER";
    /** Store keeper - runs the Store &amp; Inventory portal. */
    public static final String STORE_OFFICER     = "STORE_OFFICER";
=======
    public static final String SALES_OFFICER     = "SALES_OFFICER";
    public static final String ACCOUNTS_OFFICER  = "ACCOUNTS_OFFICER";
    public static final String PROCUREMENT_OFFICER = "PROCUREMENT_OFFICER";
    public static final String LOGISTICS_OFFICER = "LOGISTICS_OFFICER";
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

    /** Roles that can reach everything (admin console + all modules). */
    public static boolean isFullAccess(String roleName) {
        return SYSTEM_ADMIN.equals(roleName) || ADMIN.equals(roleName);
    }

    private RoleName() {}
}
