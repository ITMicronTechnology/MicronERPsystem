package com.micron.backend.service;

import com.micron.backend.entity.*;
import com.micron.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

/** Log Works section - each entry is stamped with the logged-in employee. */
@Service
@RequiredArgsConstructor
public class WorkLogService {

    private final DesignCreationRepository designRepo;
    private final SocialMediaTaskRepository socialRepo;
    private final InternalSupportRepository internalRepo;
    private final SoftwareJobRepository softwareJobRepo;
    private final SoftwareUpdateRepository swUpdateRepo;
    private final HardwareUpdateRepository hwUpdateRepo;
    private final AuthService authService;

    private Employee me() { return authService.currentEmployee(); }

    public DesignCreation logDesign(DesignCreation d) {
        d.setEmployee(me()); return designRepo.save(d);
    }
    public List<DesignCreation> myDesigns() {
        return designRepo.findByEmployeeIdOrderByDateTimeDesc(me().getId());
    }

    public SocialMediaTask logSocial(SocialMediaTask t) {
        t.setEmployee(me()); return socialRepo.save(t);
    }
    public List<SocialMediaTask> mySocial() {
        return socialRepo.findByEmployeeIdOrderByDateTimeDesc(me().getId());
    }

    public InternalSupportEntry logInternal(InternalSupportEntry e) {
        e.setEmployee(me()); return internalRepo.save(e);
    }
    public List<InternalSupportEntry> myInternal() {
        return internalRepo.findByEmployeeIdOrderByDateTimeDesc(me().getId());
    }

    public SoftwareJob logSoftwareJob(SoftwareJob s) {
        s.setEmployee(me()); return softwareJobRepo.save(s);
    }
    public List<SoftwareJob> mySoftwareJobs() {
        return softwareJobRepo.findByEmployeeIdOrderByDateTimeDesc(me().getId());
    }

    public SoftwareUpdate logSoftwareUpdate(SoftwareUpdate u) {
        u.setEmployee(me()); return swUpdateRepo.save(u);
    }
    public List<SoftwareUpdate> mySoftwareUpdates() {
        return swUpdateRepo.findByEmployeeIdOrderByDateTimeDesc(me().getId());
    }

    public HardwareUpdate logHardwareUpdate(HardwareUpdate u) {
        u.setEmployee(me()); return hwUpdateRepo.save(u);
    }
    public List<HardwareUpdate> myHardwareUpdates() {
        return hwUpdateRepo.findByEmployeeIdOrderByDateTimeDesc(me().getId());
    }
}
