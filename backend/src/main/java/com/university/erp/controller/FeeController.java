package com.university.erp.controller;

import com.university.erp.dto.request.FeeRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.FeeResponse;
import com.university.erp.entity.enums.PaymentStatus;
import com.university.erp.service.impl.FeeService;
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
@RequestMapping("/fees")
@RequiredArgsConstructor
@Tag(name = "Fees", description = "Fee management endpoints")
public class FeeController {

    private final FeeService feeService;

    private final CurrentUserService currentUserService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<FeeResponse>> create(@Valid @RequestBody FeeRequest request) {
        return ResponseEntity.ok(ApiResponse.success(feeService.create(request), "Fee record created"));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Page<FeeResponse>>> getAll(
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(feeService.getAll(status, search,
                com.university.erp.util.Pages.of(page, size,
                        org.springframework.data.domain.Sort.by("dueDate").descending().and(
                                org.springframework.data.domain.Sort.by("id").descending())))));
    }

    /** The logged-in student's own fee statement. */
    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<List<FeeResponse>>> getMyFees() {
        return ResponseEntity.ok(ApiResponse.success(
                feeService.getByStudent(currentUserService.getCurrentStudent().getId())));
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<FeeResponse>>> getByStudent(@PathVariable Long studentId) {
        currentUserService.assertStudentAccess(studentId);
        return ResponseEntity.ok(ApiResponse.success(feeService.getByStudent(studentId)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDENT')")
    public ResponseEntity<ApiResponse<FeeResponse>> getById(@PathVariable Long id) {
        FeeResponse fee = feeService.getById(id);
        currentUserService.assertStudentAccess(fee.getStudentId());
        return ResponseEntity.ok(ApiResponse.success(fee));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<FeeResponse>> update(
            @PathVariable Long id, @Valid @RequestBody FeeRequest request) {
        return ResponseEntity.ok(ApiResponse.success(feeService.update(id, request), "Fee updated"));
    }

    /** Recording a payment is an accounts-office (admin) action only. */
    @PatchMapping("/{id}/pay")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<FeeResponse>> markAsPaid(
            @PathVariable Long id,
            @RequestParam(required = false) String transactionId,
            @RequestParam(required = false) com.university.erp.entity.enums.PaymentMethod method) {
        return ResponseEntity.ok(ApiResponse.success(
                feeService.markAsPaid(id, transactionId, method), "Payment recorded"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        feeService.delete(id);
        return ResponseEntity.ok(ApiResponse.success(null, "Fee record deleted"));
    }
}
