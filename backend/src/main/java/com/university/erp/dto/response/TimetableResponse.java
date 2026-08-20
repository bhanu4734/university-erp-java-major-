package com.university.erp.dto.response;

import com.university.erp.entity.enums.Day;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TimetableResponse {
    private Long id;
    private Long courseId;
    private String courseCode;
    private String courseName;
    private Long facultyId;
    private String facultyName;
    private String classroom;
    private Day day;
    private LocalTime startTime;
    private LocalTime endTime;
    private Integer semester;
    private String section;
}
