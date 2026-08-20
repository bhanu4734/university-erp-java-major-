package com.university.erp.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CourseRequest {

    @NotBlank(message = "Course code is required")
    private String courseCode;

    @NotBlank(message = "Course name is required")
    private String courseName;

    private Integer credits;

    private Integer semester;

    @NotNull(message = "Department is required")
    private Long departmentId;

    private String description;
}
