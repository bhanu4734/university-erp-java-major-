package com.university.erp.dto.request;

import com.university.erp.entity.enums.AttendanceStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class AttendanceRequest {

    @NotNull(message = "Course ID is required")
    private Long courseId;

    @NotNull(message = "Date is required")
    private LocalDate attendanceDate;

    @NotEmpty(message = "Attendance records are required")
    @Valid
    private List<AttendanceRecord> records;

    @Data
    public static class AttendanceRecord {
        @NotNull(message = "Student ID is required")
        private Long studentId;
        @NotNull(message = "Attendance status is required")
        private AttendanceStatus status;
        @jakarta.validation.constraints.Size(max = 500, message = "Remarks are too long")
        private String remarks;
    }
}
