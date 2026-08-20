package com.university.erp.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CourseResponse {
    private Long id;
    private String courseCode;
    private String courseName;
    private Integer credits;
    private Integer semester;
    private Long departmentId;
    private String departmentName;
    private String description;
    private boolean active;
    private LocalDateTime createdAt;
    @Builder.Default
    private Integer capacity = 60;
    private Integer enrolledCount;
}
