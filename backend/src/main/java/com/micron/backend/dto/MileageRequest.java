package com.micron.backend.dto;

import java.time.LocalDate;

/** Daily mileage entry. Posting the same day again updates that day's row. */
public record MileageRequest(
        LocalDate day,
        Integer startKm,
        Integer endKm,
        String vehicleNo,
        String remarks
) {}
