package com.university.erp.controller;

import com.university.erp.dto.request.MarksRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.MarksResponse;
import com.university.erp.service.impl.MarksService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import com.university.erp.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/marks")
@RequiredArgsConstructor
@Tag(name = "Marks", description = "Marks management endpoints")
public class MarksController {

    private final MarksService marksService;

    private final CurrentUserService currentUserService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public ResponseEntity<ApiResponse<MarksResponse>> create(@Valid @RequestBody MarksRequest request) {
        return ResponseEntity.ok(ApiResponse.success(marksService.create(request), "Marks saved"));
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<MarksResponse>>> getByStudent(@PathVariable Long studentId) {
        currentUserService.assertStudentAccess(studentId);
        return ResponseEntity.ok(ApiResponse.success(marksService.getByStudent(studentId)));
    }

    @GetMapping("/student/{studentId}/semester/{semester}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<MarksResponse>>> getByStudentAndSemester(
            @PathVariable Long studentId, @PathVariable Integer semester) {
        currentUserService.assertStudentAccess(studentId);
        return ResponseEntity.ok(ApiResponse.success(
                marksService.getByStudentAndSemester(studentId, semester)));
    }

    @GetMapping("/course/{courseId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public ResponseEntity<ApiResponse<Page<MarksResponse>>> getByCourse(
            @PathVariable Long courseId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                marksService.getByCourse(courseId, com.university.erp.util.Pages.of(page, size))));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    public ResponseEntity<ApiResponse<MarksResponse>> update(
            @PathVariable Long id, @Valid @RequestBody MarksRequest request) {
        return ResponseEntity.ok(ApiResponse.success(marksService.update(id, request), "Marks updated"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        marksService.delete(id);
        return ResponseEntity.ok(ApiResponse.success(null, "Marks deleted"));
    }
}
