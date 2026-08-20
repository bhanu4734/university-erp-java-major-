package com.university.erp.dto.response;

import com.university.erp.entity.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponse {
    private Long id;
    private String title;
    private String message;
    private Role targetRole;
    private boolean active;
    private boolean important;
    private LocalDateTime createdAt;
}
