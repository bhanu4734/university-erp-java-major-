package com.university.erp.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssignmentResponse {
    private Long id;
    private String title;
    private String description;
    private LocalDate dueDate;
    private Long facultyId;
    private String facultyName;
    private Long courseId;
    private String courseCode;
    private String courseName;
    private Integer maxMarks;
    private boolean active;
    private long submissionCount;
    private LocalDateTime createdAt;
}
