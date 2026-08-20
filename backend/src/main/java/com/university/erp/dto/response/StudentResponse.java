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
public class StudentResponse {
    private Long id;
    private Long userId;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private String rollNumber;
    private Long departmentId;
    private String departmentName;
    private Integer semester;
    private String section;
    private Integer admissionYear;
    private String guardianName;
    private String guardianPhone;
    private LocalDateTime createdAt;
}
