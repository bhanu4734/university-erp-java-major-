package com.university.erp.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class StudentRequest {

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

    // Optional: blank on update means "keep current password"; blank on create uses the default.
    // Length is checked in StudentService only when a password is actually supplied.
    @Size(max = 100, message = "Password is too long")
    private String password;

    @Size(max = 20, message = "Phone number is too long")
    private String phone;

    @NotBlank(message = "Roll number is required")
    @Size(max = 50, message = "Roll number is too long")
    private String rollNumber;

    @NotNull(message = "Department is required")
    private Long departmentId;

    @NotNull(message = "Semester is required")
    @Min(value = 1, message = "Semester must be between 1 and 8")
    @Max(value = 8, message = "Semester must be between 1 and 8")
    private Integer semester;

    @Size(max = 10, message = "Section is too long")
    private String section;

    @Min(value = 1950, message = "Admission year is not valid")
    @Max(value = 2100, message = "Admission year is not valid")
    private Integer admissionYear;

    @Size(max = 150, message = "Guardian name is too long")
    private String guardianName;

    @Size(max = 20, message = "Guardian phone is too long")
    private String guardianPhone;
}
