package com.university.erp.controller;

import com.university.erp.dto.request.StudentRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.StudentResponse;
import com.university.erp.service.impl.StudentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import com.university.erp.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/students")
@RequiredArgsConstructor
@Tag(name = "Students", description = "Student management endpoints")
public class StudentController {

    private final StudentService studentService;

    private final CurrentUserService currentUserService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Create a new student")
    public ResponseEntity<ApiResponse<StudentResponse>> create(@Valid @RequestBody StudentRequest request) {
        return ResponseEntity.ok(ApiResponse.success(studentService.create(request), "Student created"));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    @Operation(summary = "Get all students with optional filters")
    public ResponseEntity<ApiResponse<Page<StudentResponse>>> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Integer semester,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {

        Sort sort = sortDir.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        PageRequest pageable = com.university.erp.util.Pages.of(page, size, sort);
        return ResponseEntity.ok(ApiResponse.success(
                studentService.getAll(search, departmentId, semester, pageable)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    @Operation(summary = "Get student by ID")
    public ResponseEntity<ApiResponse<StudentResponse>> getById(@PathVariable Long id) {
        currentUserService.assertStudentAccess(id);
        return ResponseEntity.ok(ApiResponse.success(studentService.getById(id)));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Get the logged-in student's profile")
    public ResponseEntity<ApiResponse<StudentResponse>> getMe() {
        return ResponseEntity.ok(ApiResponse.success(
                studentService.getByUserId(currentUserService.getCurrentUserId())));
    }

    @GetMapping("/by-user/{userId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDENT')")
    @Operation(summary = "Get student by user ID")
    public ResponseEntity<ApiResponse<StudentResponse>> getByUserId(@PathVariable Long userId) {
        // Students may only look up their own profile (this returned anyone's before)
        currentUserService.assertSelfOrAdmin(userId);
        return ResponseEntity.ok(ApiResponse.success(studentService.getByUserId(userId)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Update a student")
    public ResponseEntity<ApiResponse<StudentResponse>> update(
            @PathVariable Long id, @Valid @RequestBody StudentRequest request) {
        return ResponseEntity.ok(ApiResponse.success(studentService.update(id, request), "Student updated"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Delete a student")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        studentService.delete(id);
        return ResponseEntity.ok(ApiResponse.success(null, "Student deleted"));
    }

    @GetMapping("/by-course/{courseId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY')")
    @Operation(summary = "Get students registered for a course")
    public ResponseEntity<ApiResponse<List<StudentResponse>>> getByCourse(@PathVariable Long courseId) {
        currentUserService.assertCanManageCourse(courseId);
        return ResponseEntity.ok(ApiResponse.success(studentService.getByCourseId(courseId)));
    }
}
