package com.university.erp.controller;

import com.university.erp.dto.request.SubmissionRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.SubmissionResponse;
import com.university.erp.security.jwt.JwtService;
import com.university.erp.service.impl.StudentService;
import com.university.erp.service.impl.SubmissionService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/submissions")
@RequiredArgsConstructor
@Tag(name = "Submissions", description = "Assignment submission endpoints")
public class SubmissionController {

    private final SubmissionService submissionService;
    private final StudentService studentService;
    private final JwtService jwtService;

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<SubmissionResponse>> submit(
            @Valid @RequestBody SubmissionRequest request,
            @RequestHeader("Authorization") String token) {
        Long userId = jwtService.extractUserId(token.substring(7));
        Long studentId = studentService.getByUserId(userId).getId();
        return ResponseEntity.ok(ApiResponse.success(
                submissionService.submit(studentId, request), "Assignment submitted successfully"));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<List<SubmissionResponse>>> getMySubmissions(
            @RequestHeader("Authorization") String token) {
        Long userId = jwtService.extractUserId(token.substring(7));
        Long studentId = studentService.getByUserId(userId).getId();
        return ResponseEntity.ok(ApiResponse.success(submissionService.getSubmissionsByStudent(studentId)));
    }

    @GetMapping("/assignment/{assignmentId}/student/{studentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<SubmissionResponse>> getSubmission(
            @PathVariable Long assignmentId,
            @PathVariable Long studentId) {
        try {
            return ResponseEntity.ok(ApiResponse.success(submissionService.getSubmission(assignmentId, studentId)));
        } catch (Exception e) {
            return ResponseEntity.ok(ApiResponse.success(null, "No submission found"));
        }
    }

    @GetMapping("/assignment/{assignmentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public ResponseEntity<ApiResponse<List<SubmissionResponse>>> getAssignmentSubmissions(
            @PathVariable Long assignmentId) {
        return ResponseEntity.ok(ApiResponse.success(submissionService.getSubmissionsByAssignment(assignmentId)));
    }

    @PatchMapping("/{id}/grade")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public ResponseEntity<ApiResponse<SubmissionResponse>> gradeSubmission(
            @PathVariable Long id,
            @RequestParam Double marks,
            @RequestParam(required = false) String feedback) {
        return ResponseEntity.ok(ApiResponse.success(submissionService.gradeSubmission(id, marks, feedback)));
    }
}
