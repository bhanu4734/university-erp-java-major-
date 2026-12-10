package com.university.erp.controller;

import com.university.erp.dto.request.TimetableRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.TimetableResponse;
import com.university.erp.entity.enums.Day;
import com.university.erp.security.CurrentUserService;
import com.university.erp.service.impl.TimetableService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/timetables")
@RequiredArgsConstructor
@Tag(name = "Timetables", description = "Timetable management endpoints")
public class TimetableController {

    private final TimetableService timetableService;
    private final CurrentUserService currentUserService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<TimetableResponse>> create(@Valid @RequestBody TimetableRequest request) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.create(request), "Timetable created"));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<TimetableResponse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(timetableService.getAll()));
    }

    @GetMapping("/faculty/my")
    @PreAuthorize("hasRole('FACULTY')")
    public ResponseEntity<ApiResponse<List<TimetableResponse>>> getMyTimetable() {
        Long userId = currentUserService.getCurrentUserId();
        return ResponseEntity.ok(ApiResponse.success(timetableService.getByFaculty(userId)));
    }

    @GetMapping("/faculty/my/today")
    @PreAuthorize("hasRole('FACULTY')")
    public ResponseEntity<ApiResponse<List<TimetableResponse>>> getMyTodayClasses() {
        Long userId = currentUserService.getCurrentUserId();
        java.time.DayOfWeek dow = java.time.LocalDate.now().getDayOfWeek();
        if (dow == java.time.DayOfWeek.SUNDAY) {
            return ResponseEntity.ok(ApiResponse.success(List.of()));
        }
        Day today = Day.valueOf(dow.name());
        return ResponseEntity.ok(ApiResponse.success(timetableService.getByFacultyAndDay(userId, today)));
    }

    @GetMapping("/semester/{semester}/section/{section}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<TimetableResponse>>> getBySemesterAndSection(
            @PathVariable Integer semester, @PathVariable String section) {
        return ResponseEntity.ok(ApiResponse.success(
                timetableService.getBySemesterAndSection(semester, section)));
    }

    @GetMapping("/day/{day}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<TimetableResponse>>> getByDay(@PathVariable Day day) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.getByDay(day)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'FACULTY', 'STUDENT')")
    public ResponseEntity<ApiResponse<TimetableResponse>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.getById(id)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<TimetableResponse>> update(
            @PathVariable Long id, @Valid @RequestBody TimetableRequest request) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.update(id, request), "Timetable updated"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        timetableService.delete(id);
        return ResponseEntity.ok(ApiResponse.success(null, "Timetable deleted"));
    }
}
