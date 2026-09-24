package com.micron.backend.dto;

import com.micron.backend.entity.TechnicalResponse;

public record JobDetailDto(
        JobCardDto job,
        TechnicalResponse response   // null until the employee starts working
) {}
