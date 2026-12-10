package com.university.erp.controller;

import com.university.erp.dto.request.StudentCourseRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.StudentCourseResponse;
import com.university.erp.security.CurrentUserService;
import com.university.erp.service.impl.StudentCourseService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/student-courses")
@RequiredArgsConstructor
@Tag(name = "Student Courses", description = "Course registration endpoints")
public class StudentCourseController {

    private final StudentCourseService studentCourseService;
    private final CurrentUserService currentUserService;

    @PostMapping("/register")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<StudentCourseResponse>> register(
            @Valid @RequestBody StudentCourseRequest request) {
        Long studentId = currentUserService.getCurrentStudent().getId();
        return ResponseEntity.ok(ApiResponse.success(
                studentCourseService.register(studentId, request), "Successfully registered for course"));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<List<StudentCourseResponse>>> getMyRegisteredCourses() {
        Long studentId = currentUserService.getCurrentStudent().getId();
        return ResponseEntity.ok(ApiResponse.success(studentCourseService.getRegisteredCourses(studentId)));
    }

    @DeleteMapping("/deregister/{courseId}")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<Void>> deregister(@PathVariable Long courseId) {
        Long studentId = currentUserService.getCurrentStudent().getId();
        studentCourseService.deregister(studentId, courseId);
        return ResponseEntity.ok(ApiResponse.success(null, "Successfully deregistered from course"));
    }
}
