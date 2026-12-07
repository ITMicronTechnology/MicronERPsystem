package com.micron.backend.controller;

<<<<<<< HEAD
import com.micron.backend.dto.ProfileResponse;
import com.micron.backend.entity.Employee;
import com.micron.backend.entity.User;
=======
import com.micron.backend.entity.Employee;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import com.micron.backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class ProfileController {

    private final AuthService authService;

<<<<<<< HEAD
    /** 06 My Profile — the logged-in employee's own record. */
    @GetMapping
    public ProfileResponse myProfile() {
        User user = authService.currentUser();          // username → user → employee
        Employee e = user.getEmployee();

        return ProfileResponse.builder()
                .employeeId(e == null ? null : e.getId())
                .fullName(e == null ? user.getUsername() : e.getFullName())
                .firstName(e == null ? null : e.getFirstName())
                .lastName(e == null ? null : e.getLastName())
                .nic(e == null ? null : e.getNic())
                .email(e == null ? null : e.getEmail())
                .phone(e == null ? null : e.getPhone())
                .mobile(e == null ? null : e.getMobile())
                .designation(e == null ? null : e.getDesignation())
                .department(e == null || e.getDepartment() == null
                        ? null : e.getDepartment().getDepartmentName())
                .joinedDate(e == null ? null : e.getJoinedDate())
                .status(e == null ? null : e.getStatus())
                .username(user.getUsername())
                .roleName(user.getRole() == null ? null : user.getRole().getRoleName())
                .image(e == null ? null : AuthService.toDataUrl(e.getImage()))
                .build();
    }
}
=======
    /** 06 My Profile - the logged-in employee's own record. */
    @GetMapping
    public Employee myProfile() {
        return authService.currentEmployee();
    }
}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
