package com.university.erp.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MarksResponse {
    private Long id;
    private Long studentId;
    private String studentName;
    private String rollNumber;
    private Long courseId;
    private String courseCode;
    private String courseName;
    private Integer courseCredits;
    private Double internalMarks;
    private Double externalMarks;
    private Double totalMarks;
    private String grade;
    private Integer semester;
    private String examType;
}
