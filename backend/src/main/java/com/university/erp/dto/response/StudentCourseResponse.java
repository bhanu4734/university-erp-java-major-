package com.university.erp.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StudentCourseResponse {
    private Long id;
    private Long studentId;
    private Long courseId;
    private String courseCode;
    private String courseName;
    private Long facultyId;
    private String facultyName;
}
