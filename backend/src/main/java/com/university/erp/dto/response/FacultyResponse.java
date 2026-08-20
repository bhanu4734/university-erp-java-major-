package com.university.erp.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FacultyResponse {
    private Long id;
    private Long userId;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private String employeeId;
    private Long departmentId;
    private String departmentName;
    private String designation;
    private String qualification;
    private Integer experience;
    private LocalDateTime createdAt;
}
