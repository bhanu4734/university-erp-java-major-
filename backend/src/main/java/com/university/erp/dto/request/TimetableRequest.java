package com.university.erp.dto.request;

import com.university.erp.entity.enums.Day;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.time.LocalTime;

@Data
public class TimetableRequest {

    @NotNull(message = "Course is required")
    private Long courseId;

    @NotNull(message = "Faculty is required")
    private Long facultyId;

    @Size(max = 50, message = "Classroom is too long")
    private String classroom;

    @NotNull(message = "Day is required")
    private Day day;

    @NotNull(message = "Start time is required")
    private LocalTime startTime;

    @NotNull(message = "End time is required")
    private LocalTime endTime;

    @NotNull(message = "Semester is required")
    @Min(value = 1, message = "Semester must be between 1 and 8")
    @Max(value = 8, message = "Semester must be between 1 and 8")
    private Integer semester;

    @Size(max = 10, message = "Section is too long")
    private String section;
}
