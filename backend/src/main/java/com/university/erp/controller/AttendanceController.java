package com.university.erp.controller;

import com.university.erp.dto.request.AttendanceRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.AttendanceResponse;
import com.university.erp.service.impl.AttendanceService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import com.university.erp.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/attendance")
@RequiredArgsConstructor
@Tag(name = "Attendance", description = "Attendance management endpoints")
public class AttendanceController {

    private final AttendanceService attendanceService;

    private final CurrentUserService currentUserService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> markAttendance(
            @Valid @RequestBody AttendanceRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.markAttendance(request), "Attendance saved"));
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getByStudent(
            @PathVariable Long studentId) {
        currentUserService.assertStudentAccess(studentId);
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getByStudent(studentId)));
    }

    @GetMapping("/student/{studentId}/course/{courseId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getByStudentAndCourse(
            @PathVariable Long studentId, @PathVariable Long courseId) {
        currentUserService.assertStudentAccess(studentId);
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.getByStudentAndCourse(studentId, courseId)));
    }

    @GetMapping("/percentage/student/{studentId}/course/{courseId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<Double>> getAttendancePercentage(
            @PathVariable Long studentId, @PathVariable Long courseId) {
        currentUserService.assertStudentAccess(studentId);
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.getAttendancePercentage(studentId, courseId)));
    }

    @GetMapping("/course/{courseId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getByCourseAndDate(
            @PathVariable Long courseId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getByCourseAndDate(courseId, date)));
    }

    @GetMapping("/faculty/today")
    @PreAuthorize("hasRole('FACULTY')")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getFacultyTodayAttendance() {
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.getByFacultyAndDate(LocalDate.now())));
    }

    @GetMapping("/faculty/date")
    @PreAuthorize("hasRole('FACULTY')")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getByFacultyAndDate(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.getByFacultyAndDate(date)));
    }
}
