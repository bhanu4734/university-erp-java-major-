package com.university.erp.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class DepartmentRequest {

    @NotBlank(message = "Department name is required")
    @Size(max = 150, message = "Department name is too long")
    private String departmentName;

    private String description;

    /** Optional on update: set true to reactivate a deactivated department. */
    private Boolean active;
}
