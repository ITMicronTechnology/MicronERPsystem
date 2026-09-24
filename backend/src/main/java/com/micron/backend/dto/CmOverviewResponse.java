package com.micron.backend.dto;

import com.micron.backend.entity.IntakeRecord;
import java.util.List;

/** Customer Management overview: pipeline counts + recent intakes. */
public record CmOverviewResponse(
        long intakesTotal,
        long stageIntake,
        long stageDiagnosis,
        long stageRepair,
        long stageReady,
        long stageDelivered,
        long diagnosisRecords,
        long deliveryRecords,
        long installationSheets,
        List<IntakeRecord> recentIntakes
) {}
