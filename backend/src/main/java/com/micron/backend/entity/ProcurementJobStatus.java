package com.micron.backend.entity;

/** Lifecycle of a procurement job: assigned → worked on → done, or sent back. */
public enum ProcurementJobStatus { PENDING, IN_PROGRESS, COMPLETED, REJECTED }
