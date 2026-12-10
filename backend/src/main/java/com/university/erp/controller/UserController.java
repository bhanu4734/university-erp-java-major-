package com.university.erp.controller;

import com.university.erp.dto.request.ChangePasswordRequest;
import com.university.erp.dto.request.ProfileUpdateRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.AuthResponse;
import com.university.erp.security.CurrentUserService;
import com.university.erp.service.impl.AuthService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Self-service profile endpoints for the logged-in user (any role). */
@RestController
@RequestMapping("/users/me")
@RequiredArgsConstructor
@Tag(name = "Profile", description = "Current user profile endpoints")
public class UserController {

    private final AuthService authService;
    private final CurrentUserService currentUserService;

    @GetMapping
    public ResponseEntity<ApiResponse<AuthResponse>> getProfile() {
        return ResponseEntity.ok(ApiResponse.success(
                authService.getProfile(currentUserService.getCurrentUser())));
    }

    @PutMapping
    public ResponseEntity<ApiResponse<AuthResponse>> updateProfile(@Valid @RequestBody ProfileUpdateRequest request) {
        Long userId = currentUserService.getCurrentUser().getId();
        return ResponseEntity.ok(ApiResponse.success(
                authService.updateProfile(userId, request), "Profile updated"));
    }

    @PutMapping("/password")
    public ResponseEntity<ApiResponse<Void>> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        Long userId = currentUserService.getCurrentUser().getId();
        authService.changePassword(userId, request);
        return ResponseEntity.ok(ApiResponse.success(null, "Password changed"));
    }
}
