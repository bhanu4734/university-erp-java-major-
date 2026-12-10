package com.university.erp.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class SubmissionRequest {

    @NotNull(message = "Assignment ID is required")
    private Long assignmentId;

    @Size(max = 500, message = "File path is too long")
    private String filePath;

    @NotBlank(message = "File name or submission details are required")
    @Size(max = 255, message = "File name is too long")
    private String fileName;
}
