package com.university.erp.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class MarksRequest {

    @NotNull
    private Long studentId;

    @NotNull
    private Long courseId;

    private Double internalMarks;

    private Double externalMarks;

    private Integer semester;

    private String examType;
}
