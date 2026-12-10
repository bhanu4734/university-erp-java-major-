package com.university.erp.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class CourseRequest {

    @NotBlank(message = "Course code is required")
    @Size(max = 20, message = "Course code is too long")
    private String courseCode;

    @NotBlank(message = "Course name is required")
    @Size(max = 200, message = "Course name is too long")
    private String courseName;

    @Min(value = 1, message = "Credits must be between 1 and 10")
    @Max(value = 10, message = "Credits must be between 1 and 10")
    private Integer credits;

    @Min(value = 1, message = "Semester must be between 1 and 8")
    @Max(value = 8, message = "Semester must be between 1 and 8")
    private Integer semester;

    @NotNull(message = "Department is required")
    private Long departmentId;

    private String description;

    /** Optional on update: set true to reactivate a deactivated course. */
    private Boolean active;
}
