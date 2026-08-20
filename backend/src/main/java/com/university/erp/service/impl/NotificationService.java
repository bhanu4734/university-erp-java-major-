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
                .title(request.getTitle())
                .message(request.getMessage())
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
        notification.setTitle(request.getTitle());
        notification.setMessage(request.getMessage());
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

    @Transactional
    public void markAsRead(Long userId, Long notificationId) {
        if (notificationReadRepository.existsByUserIdAndNotificationId(userId, notificationId)) {
            return;
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", notificationId));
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
        for (Notification n : list) {
            if (!notificationReadRepository.existsByUserIdAndNotificationId(userId, n.getId())) {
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
        long total;
        if (user.getRole() == Role.ADMIN) {
            total = notificationRepository.countByActiveTrue();
        } else {
            total = notificationRepository.countByActiveTrueAndTargetRoleOrTargetRoleIsNull(user.getRole());
        }
        long read = notificationReadRepository.findByUserId(userId).size();
        return Math.max(0, total - read);
    }
}
