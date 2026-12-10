package com.university.erp.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class FacultyRequest {

    @NotBlank(message = "First name is required")
    @Size(max = 100, message = "First name is too long")
    private String firstName;

    @NotBlank(message = "Last name is required")
    @Size(max = 100, message = "Last name is too long")
    private String lastName;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    @Size(max = 255, message = "Email is too long")
    private String email;

    // Optional: blank on update keeps the current password; blank on create uses the default.
    @Size(max = 100, message = "Password is too long")
    private String password;

    @Size(max = 20, message = "Phone number is too long")
    private String phone;

    @NotBlank(message = "Employee ID is required")
    @Size(max = 50, message = "Employee ID is too long")
    private String employeeId;

    @NotNull(message = "Department is required")
    private Long departmentId;

    @Size(max = 100, message = "Designation is too long")
    private String designation;

    @Size(max = 200, message = "Qualification is too long")
    private String qualification;

    @Min(value = 0, message = "Experience cannot be negative")
    @Max(value = 70, message = "Experience is not valid")
    private Integer experience;
}
