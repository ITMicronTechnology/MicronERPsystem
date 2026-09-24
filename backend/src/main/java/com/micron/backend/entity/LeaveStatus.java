package com.micron.backend.entity;

/** Lifecycle of a leave request. Only ADMIN / SYSTEM_ADMIN may approve or reject. */
public enum LeaveStatus { PENDING, APPROVED, REJECTED, CANCELLED }
