package com.university.erp.controller;

import com.university.erp.dto.request.AttendanceRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.AttendanceResponse;
import com.university.erp.security.jwt.JwtService;
import com.university.erp.service.impl.AttendanceService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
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
    private final JwtService jwtService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> markAttendance(
            @Valid @RequestBody AttendanceRequest request,
            @RequestHeader("Authorization") String token) {
        Long userId = jwtService.extractUserId(token.substring(7));
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.markAttendance(request, userId), "Attendance marked"));
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getByStudent(
            @PathVariable Long studentId) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getByStudent(studentId)));
    }

    @GetMapping("/student/{studentId}/course/{courseId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getByStudentAndCourse(
            @PathVariable Long studentId, @PathVariable Long courseId) {
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.getByStudentAndCourse(studentId, courseId)));
    }

    @GetMapping("/percentage/student/{studentId}/course/{courseId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<Double>> getAttendancePercentage(
            @PathVariable Long studentId, @PathVariable Long courseId) {
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.getAttendancePercentage(studentId, courseId)));
    }

    @GetMapping("/faculty/today")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getFacultyTodayAttendance(
            @RequestHeader("Authorization") String token) {
        Long userId = jwtService.extractUserId(token.substring(7));
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.getByFacultyAndDate(userId, LocalDate.now())));
    }

    @GetMapping("/faculty/date")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public ResponseEntity<ApiResponse<List<AttendanceResponse>>> getByFacultyAndDate(
            @RequestHeader("Authorization") String token,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        Long userId = jwtService.extractUserId(token.substring(7));
        return ResponseEntity.ok(ApiResponse.success(
                attendanceService.getByFacultyAndDate(userId, date)));
    }
}
