package com.micron.backend.dto;

/**
 * The technician's findings on a returned unit.
 *
 * Sent by "Save as draft" (keeps the unit In Progress and flags it as a draft)
 * and by "Complete repair" (closes it and clears the draft flag).
 */
public record RepairWorkRequest(
        String diagnosis,
        String repairNotes,
        String partsUsed
) {}
