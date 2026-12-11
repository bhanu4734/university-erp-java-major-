package com.university.erp.controller;

import com.university.erp.dto.request.OnlinePaymentRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.PaymentResponse;
import com.university.erp.dto.response.PaymentSummaryResponse;
import com.university.erp.entity.enums.PaymentChannel;
import com.university.erp.entity.enums.PaymentMethod;
import com.university.erp.entity.enums.TransactionStatus;
import com.university.erp.service.impl.PaymentService;
import com.university.erp.util.Pages;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
@Tag(name = "Payments", description = "Online fee payments (demo gateway) and the payment ledger")
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/fees/{feeId}/online")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Pay one of your own fees online (demo gateway, no real money)")
    public ResponseEntity<ApiResponse<PaymentResponse>> payOnline(
            @PathVariable Long feeId, @Valid @RequestBody OnlinePaymentRequest request) {
        PaymentResponse payment = paymentService.payOnline(feeId, request);
        String message = payment.getStatus() == TransactionStatus.SUCCESS
                ? "Payment successful" : "Payment failed: " + payment.getFailureReason();
        return ResponseEntity.ok(ApiResponse.success(payment, message));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Page<PaymentResponse>>> getAll(
            @RequestParam(required = false) PaymentChannel channel,
            @RequestParam(required = false) PaymentMethod method,
            @RequestParam(required = false) TransactionStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getAll(channel, method, status, search,
                Pages.of(page, size, Sort.by("paidAt").descending()))));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PaymentSummaryResponse>> summary() {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getSummary()));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> getMy() {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getMy()));
    }

    @GetMapping("/fee/{feeId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDENT')")
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> getByFee(@PathVariable Long feeId) {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getByFee(feeId)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STUDENT')")
    public ResponseEntity<ApiResponse<PaymentResponse>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(paymentService.getById(id)));
    }

    @GetMapping("/banks")
    public ResponseEntity<ApiResponse<List<String>>> banks() {
        return ResponseEntity.ok(ApiResponse.success(PaymentService.BANKS.stream().sorted().toList()));
    }
}
