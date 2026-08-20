package com.university.erp.dto.response;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class SubmissionResponse {
    private Long id;
    private Long assignmentId;
    private String assignmentTitle;
    private Long studentId;
    private String studentName;
    private LocalDateTime submittedDate;
    private String filePath;
    private String fileName;
    private Double marks;
    private String feedback;
    private boolean graded;
}
