package com.micron.backend.entity;

/**
 * Who raised the delivery job. Drives the tabs on the Logistics "My Jobs"
 * page and the red badge count in the sidebar (ADMIN and IT_DEPARTMENT jobs
 * are the ones flagged).
 */
public enum DeliveryJobSource { ADMIN, SYSTEM_ADMIN, IT_DEPARTMENT, EMERGENCY, ACCOUNTS }
