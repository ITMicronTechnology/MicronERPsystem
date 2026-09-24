package com.micron.backend.dto;

import lombok.*;
import java.time.LocalDate;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProfileResponse {
    private Long employeeId;
    private String fullName;
    private String firstName;
    private String lastName;
    private String nic;
    private String email;
    private String phone;
    private String mobile;
    private String designation;
    private String department;
    private LocalDate joinedDate;
    private String status;

    /** Which account is logged in — relevant now that one employee may have several. */
    private String username;
    private String roleName;

    /** Ready-to-use data URL. The frontend does no string handling. */
    private String image;
}