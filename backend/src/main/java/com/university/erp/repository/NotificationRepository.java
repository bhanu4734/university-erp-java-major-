package com.university.erp.repository;

import com.university.erp.entity.Notification;
import com.university.erp.entity.enums.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("SELECT n FROM Notification n WHERE n.active = true AND " +
           "(n.targetRole IS NULL OR n.targetRole = :role) ORDER BY n.createdAt DESC")
    Page<Notification> findByRoleOrGlobal(@Param("role") Role role, Pageable pageable);

    Page<Notification> findByActiveTrue(Pageable pageable);

    long countByActiveTrue();

    // Derived-name version parsed as "(active AND role = ?) OR role IS NULL", which counted
    // deactivated global notifications as unread.
    @Query("SELECT COUNT(n) FROM Notification n WHERE n.active = true AND " +
           "(n.targetRole IS NULL OR n.targetRole = :role)")
    long countVisibleForRole(@Param("role") Role role);

    @Query("SELECT COUNT(nr) FROM NotificationRead nr WHERE nr.user.id = :userId AND nr.notification.active = true AND " +
           "(nr.notification.targetRole IS NULL OR nr.notification.targetRole = :role)")
    long countReadVisibleForRole(@Param("userId") Long userId, @Param("role") Role role);
}
