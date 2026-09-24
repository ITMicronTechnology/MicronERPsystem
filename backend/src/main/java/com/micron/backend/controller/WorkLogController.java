package com.micron.backend.controller;

import com.micron.backend.entity.*;
import com.micron.backend.service.WorkLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** 05 Log Works - same sections as the employee UI. */
@RestController
@RequestMapping("/api/worklogs")
@RequiredArgsConstructor
public class WorkLogController {

    private final WorkLogService workLogService;

    @PostMapping("/design")
    public DesignCreation logDesign(@RequestBody DesignCreation body) {
        return workLogService.logDesign(body);
    }
    @GetMapping("/design")
    public List<DesignCreation> myDesigns() { return workLogService.myDesigns(); }

    @PostMapping("/social")
    public SocialMediaTask logSocial(@RequestBody SocialMediaTask body) {
        return workLogService.logSocial(body);
    }
    @GetMapping("/social")
    public List<SocialMediaTask> mySocial() { return workLogService.mySocial(); }

    @PostMapping("/internal-support")
    public InternalSupportEntry logInternal(@RequestBody InternalSupportEntry body) {
        return workLogService.logInternal(body);
    }
    @GetMapping("/internal-support")
    public List<InternalSupportEntry> myInternal() { return workLogService.myInternal(); }

    @PostMapping("/software-job")
    public SoftwareJob logSoftwareJob(@RequestBody SoftwareJob body) {
        return workLogService.logSoftwareJob(body);
    }
    @GetMapping("/software-job")
    public List<SoftwareJob> mySoftwareJobs() { return workLogService.mySoftwareJobs(); }

    @PostMapping("/software-update")
    public SoftwareUpdate logSoftwareUpdate(@RequestBody SoftwareUpdate body) {
        return workLogService.logSoftwareUpdate(body);
    }
    @GetMapping("/software-update")
    public List<SoftwareUpdate> mySoftwareUpdates() { return workLogService.mySoftwareUpdates(); }

    @PostMapping("/hardware-update")
    public HardwareUpdate logHardwareUpdate(@RequestBody HardwareUpdate body) {
        return workLogService.logHardwareUpdate(body);
    }
    @GetMapping("/hardware-update")
    public List<HardwareUpdate> myHardwareUpdates() { return workLogService.myHardwareUpdates(); }
}
