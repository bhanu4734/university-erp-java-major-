package com.university.erp.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class StudentCourseRequest {

    @NotNull(message = "Course ID is required")
    private Long courseId;

    @NotNull(message = "Faculty ID is required")
    private Long facultyId;
}
