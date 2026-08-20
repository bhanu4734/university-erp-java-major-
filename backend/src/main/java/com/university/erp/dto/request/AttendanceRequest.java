package com.university.erp.dto.request;

import com.university.erp.entity.enums.AttendanceStatus;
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

    @NotNull(message = "Attendance records are required")
    private List<AttendanceRecord> records;

    @Data
    public static class AttendanceRecord {
        private Long studentId;
        private AttendanceStatus status;
        private String remarks;
    }
}
