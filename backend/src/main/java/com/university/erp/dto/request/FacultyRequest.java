package com.university.erp.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class FacultyRequest {

    @NotBlank(message = "First name is required")
    private String firstName;

    @NotBlank(message = "Last name is required")
    private String lastName;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    private String password;

    private String phone;

    @NotBlank(message = "Employee ID is required")
    private String employeeId;

    @NotNull(message = "Department is required")
    private Long departmentId;

    private String designation;

    private String qualification;

    private Integer experience;
}
