package com.university.erp.repository;

import com.university.erp.entity.NotificationRead;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationReadRepository extends JpaRepository<NotificationRead, Long> {
    List<NotificationRead> findByUserId(Long userId);
    Optional<NotificationRead> findByUserIdAndNotificationId(Long userId, Long notificationId);
    boolean existsByUserIdAndNotificationId(Long userId, Long notificationId);
}
