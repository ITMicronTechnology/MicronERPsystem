package com.micron.backend.dto;

import java.time.LocalDate;

/** Body of the "Apply for leave" form. */
public record LeaveApplyRequest(
        String leaveType,          // MEDICAL | CASUAL | SHORT | ANNUAL | NO_PAY
        LocalDate fromDate,
        LocalDate toDate,
        Boolean halfDay,
        String reason,
        String contactDuringLeave
) {}
