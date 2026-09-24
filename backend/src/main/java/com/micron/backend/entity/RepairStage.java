package com.micron.backend.entity;

/**
 * Where a returned unit is in the repair queue.
 *
 * A return lands in REPAIR_PENDING. The technician presses "Start repair" to
 * move it to IN_PROGRESS, where the findings can be saved as a draft as often
 * as needed, and "Complete repair" closes it as COMPLETED. The three stages are
 * the three tabs on the Return screens.
 */
public enum RepairStage { REPAIR_PENDING, IN_PROGRESS, COMPLETED }
