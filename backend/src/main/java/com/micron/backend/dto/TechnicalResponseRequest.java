package com.micron.backend.dto;

/**
 * Body for saving (draft = auto-save) or submitting a technical response.
 * If qcPass is false on submit, fromLocation/toLocation/collectionRemarks
 * are used to create the collection item.
 */
public record TechnicalResponseRequest(
        String problemFound,
        String givenSolution,
        String updatedParts,
        String serialNumbers,
        String invoice,
        String testing,
        Boolean qcPass,
        Boolean jobCompleted,
        String fromLocation,
        String toLocation,
        String collectionRemarks
) {}
