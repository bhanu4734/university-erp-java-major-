package com.university.erp.dto.request;

import com.university.erp.entity.enums.Role;
import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class NotificationRequest {

    @NotBlank(message = "Title is required")
    @Size(max = 300, message = "Title is too long")
    private String title;

    @NotBlank(message = "Message is required")
    private String message;

    /** null = everyone */
    private Role targetRole;

    private boolean important;
}
