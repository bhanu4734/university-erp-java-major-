package com.university.erp.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class MarksRequest {

    @NotNull
    private Long studentId;

    @NotNull
    private Long courseId;

    @DecimalMin(value = "0", message = "Internal marks cannot be negative")

    @DecimalMax(value = "50", message = "Internal marks cannot exceed 50")

    private Double internalMarks;

    @DecimalMin(value = "0", message = "External marks cannot be negative")

    @DecimalMax(value = "100", message = "External marks cannot exceed 100")

    private Double externalMarks;

    private Integer semester;

    private String examType;
}
