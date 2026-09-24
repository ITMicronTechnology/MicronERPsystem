package com.micron.backend.entity;

/**
 * Leave categories offered on the "Apply for leave" form.
 *
 * Yearly entitlements (see LeaveService): CASUAL 7, MEDICAL 7, MATERNITY 84,
 * PARENTS 3. SHORT leave and half days are deducted in fractions of a day,
 * and NO_PAY has no entitlement at all.
 */
public enum LeaveType { CASUAL, MEDICAL, MATERNITY, PARENTS, SHORT, ANNUAL, NO_PAY }
