package com.university.erp.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.time.LocalDate;

@Data
public class AssignmentRequest {

    @NotBlank(message = "Title is required")
    @Size(max = 300, message = "Title is too long")
    private String title;

    private String description;

    @NotNull(message = "Due date is required")
    private LocalDate dueDate;

    @NotNull(message = "Course is required")
    private Long courseId;

    @Positive(message = "Max marks must be greater than 0")
    @Max(value = 1000, message = "Max marks is too large")
    private Integer maxMarks;
}
