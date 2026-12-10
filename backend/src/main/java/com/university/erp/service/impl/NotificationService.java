package com.university.erp.service.impl;

import com.university.erp.dto.request.NotificationRequest;
import com.university.erp.dto.response.NotificationResponse;
import com.university.erp.entity.Notification;
import com.university.erp.entity.enums.Role;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import com.university.erp.repository.UserRepository;
import com.university.erp.repository.NotificationReadRepository;
import com.university.erp.entity.User;
import com.university.erp.entity.NotificationRead;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NotificationReadRepository notificationReadRepository;

    @Transactional
    public NotificationResponse create(NotificationRequest request) {
        Notification notification = Notification.builder()
                .title(request.getTitle().trim())
                .message(request.getMessage().trim())
                .targetRole(request.getTargetRole())
                .important(request.isImportant())
                .active(true)
                .build();
        notificationRepository.save(notification);
        return toResponse(notification);
    }

    @Transactional(readOnly = true)
    public Page<NotificationResponse> getAll(Pageable pageable) {
        return notificationRepository.findByActiveTrue(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<NotificationResponse> getForRole(Role role, Pageable pageable) {
        return notificationRepository.findByRoleOrGlobal(role, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public NotificationResponse getById(Long id) {
        return notificationRepository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", id));
    }

    @Transactional
    public NotificationResponse update(Long id, NotificationRequest request) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", id));
        notification.setTitle(request.getTitle().trim());
        notification.setMessage(request.getMessage().trim());
        notification.setTargetRole(request.getTargetRole());
        notification.setImportant(request.isImportant());
        notificationRepository.save(notification);
        return toResponse(notification);
    }

    @Transactional
    public void delete(Long id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", id));
        notification.setActive(false);
        notificationRepository.save(notification);
    }

    public NotificationResponse toResponse(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId()).title(n.getTitle()).message(n.getMessage())
                .targetRole(n.getTargetRole()).active(n.isActive())
                .important(n.isImportant()).createdAt(n.getCreatedAt()).build();
    }

    /** A notification the given user is allowed to see (admins see all; others only active ones for their role). */
    @Transactional(readOnly = true)
    public NotificationResponse getVisible(Long id, User user) {
        return toResponse(findVisible(id, user));
    }

    private Notification findVisible(Long id, User user) {
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", id));
        if (user.getRole() == Role.ADMIN) return n;
        boolean visible = n.isActive() && (n.getTargetRole() == null || n.getTargetRole() == user.getRole());
        if (!visible) throw new ResourceNotFoundException("Notification", id);
        return n;
    }

    @Transactional
    public void markAsRead(User user, Long notificationId) {
        if (notificationReadRepository.existsByUserIdAndNotificationId(user.getId(), notificationId)) {
            return;
        }
        Notification notification = findVisible(notificationId, user);
        NotificationRead read = NotificationRead.builder()
                .user(user)
                .notification(notification)
                .build();
        notificationReadRepository.save(read);
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        List<Notification> list = notificationRepository.findByRoleOrGlobal(user.getRole(), org.springframework.data.domain.Pageable.unpaged()).getContent();
        java.util.Set<Long> alreadyRead = new java.util.HashSet<>(getReadNotificationIds(userId));
        for (Notification n : list) {
            if (!alreadyRead.contains(n.getId())) {
                NotificationRead read = NotificationRead.builder()
                        .user(user)
                        .notification(n)
                        .build();
                notificationReadRepository.save(read);
            }
        }
    }

    @Transactional(readOnly = true)
    public List<Long> getReadNotificationIds(Long userId) {
        return notificationReadRepository.findByUserId(userId).stream()
                .map(nr -> nr.getNotification().getId())
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        // Count only notifications this user can actually see in their inbox, and subtract
        // only reads of those same notifications (reads of deleted notices were subtracted too).
        long total = notificationRepository.countVisibleForRole(user.getRole());
        long read = notificationRepository.countReadVisibleForRole(userId, user.getRole());
        return Math.max(0, total - read);
    }
}
