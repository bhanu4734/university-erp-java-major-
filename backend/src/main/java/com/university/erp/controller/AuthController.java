package com.university.erp.controller;

import com.university.erp.dto.request.LoginRequest;
import com.university.erp.dto.request.RegisterRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.AuthResponse;
import com.university.erp.service.impl.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Auth endpoints")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    @Operation(summary = "Register a new user")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(ApiResponse.success(authService.register(request), "Registration successful"));
    }

    @PostMapping("/login")
    @Operation(summary = "Login with credentials")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(ApiResponse.success(authService.login(request), "Login successful"));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Refresh access token")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(
            @RequestParam(required = false) String refreshToken,
            @RequestBody(required = false) java.util.Map<String, String> body) {
        // Accept the token in the JSON body (preferred: keeps it out of URLs and access logs)
        // or, for backwards compatibility, as a query parameter.
        String token = body != null && body.get("refreshToken") != null ? body.get("refreshToken") : refreshToken;
        return ResponseEntity.ok(ApiResponse.success(authService.refreshToken(token), "Token refreshed"));
    }
}
