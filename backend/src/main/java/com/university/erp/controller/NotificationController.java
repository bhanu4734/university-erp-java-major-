package com.university.erp.controller;

import com.university.erp.dto.request.NotificationRequest;
import com.university.erp.dto.response.ApiResponse;
import com.university.erp.dto.response.NotificationResponse;
import com.university.erp.entity.User;
import com.university.erp.security.CurrentUserService;
import com.university.erp.service.impl.NotificationService;
import com.university.erp.util.Pages;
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
@RequestMapping("/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "Notification management endpoints")
public class NotificationController {

    private final NotificationService notificationService;
    private final CurrentUserService currentUserService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<NotificationResponse>> create(
            @Valid @RequestBody NotificationRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                notificationService.create(request), "Notification created"));
    }

    /** Every broadcast (all audiences) - for the admin's broadcast manager only. */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Page<NotificationResponse>>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                notificationService.getAll(Pages.of(page, size, Sort.by("createdAt").descending()))));
    }

    /** Notifications addressed to the caller's role or to everyone. */
    @GetMapping("/my")
    public ResponseEntity<ApiResponse<Page<NotificationResponse>>> getMyNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        User user = currentUserService.getCurrentUser();
        return ResponseEntity.ok(ApiResponse.success(
                notificationService.getForRole(user.getRole(),
                        Pages.of(page, size, Sort.by("createdAt").descending()))));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<NotificationResponse>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(
                notificationService.getVisible(id, currentUserService.getCurrentUser())));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<NotificationResponse>> update(
            @PathVariable Long id, @Valid @RequestBody NotificationRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                notificationService.update(id, request), "Notification updated"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        notificationService.delete(id);
        return ResponseEntity.ok(ApiResponse.success(null, "Notification deleted"));
    }

    @PostMapping("/read/{id}")
    public ResponseEntity<ApiResponse<Void>> markAsRead(@PathVariable Long id) {
        notificationService.markAsRead(currentUserService.getCurrentUser(), id);
        return ResponseEntity.ok(ApiResponse.success(null, "Notification marked as read"));
    }

    @PostMapping("/read/all")
    public ResponseEntity<ApiResponse<Void>> markAllAsRead() {
        notificationService.markAllAsRead(currentUserService.getCurrentUserId());
        return ResponseEntity.ok(ApiResponse.success(null, "All notifications marked as read"));
    }

    @GetMapping("/read-ids")
    public ResponseEntity<ApiResponse<List<Long>>> getReadNotificationIds() {
        return ResponseEntity.ok(ApiResponse.success(
                notificationService.getReadNotificationIds(currentUserService.getCurrentUserId())));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount() {
        return ResponseEntity.ok(ApiResponse.success(
                notificationService.getUnreadCount(currentUserService.getCurrentUserId())));
    }
}
