package com.university.erp.dto.request;

import com.university.erp.entity.enums.Role;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class NotificationRequest {

    @NotBlank
    private String title;

    @NotBlank
    private String message;

    private Role targetRole;

    private boolean important;
}
