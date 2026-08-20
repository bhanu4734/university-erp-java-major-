package com.university.erp.dto.request;

import com.university.erp.entity.enums.Day;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalTime;

@Data
public class TimetableRequest {

    @NotNull
    private Long courseId;

    @NotNull
    private Long facultyId;

    private String classroom;

    @NotNull
    private Day day;

    @NotNull
    private LocalTime startTime;

    @NotNull
    private LocalTime endTime;

    @NotNull
    private Integer semester;

    private String section;
}
