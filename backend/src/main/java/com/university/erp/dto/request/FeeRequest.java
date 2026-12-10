package com.university.erp.dto.request;

import com.university.erp.entity.enums.PaymentStatus;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.time.LocalDate;

@Data
public class FeeRequest {

    @NotNull(message = "Student is required")
    private Long studentId;

    @NotNull(message = "Semester is required")
    @Min(value = 1, message = "Semester must be between 1 and 8")
    @Max(value = 8, message = "Semester must be between 1 and 8")
    private Integer semester;

    @NotNull(message = "Amount is required")
    @Positive(message = "Amount must be greater than 0")
    @DecimalMax(value = "99999999.99", message = "Amount is too large")
    private Double amount;

    @NotNull(message = "Due date is required")
    private LocalDate dueDate;

    @Size(max = 100, message = "Fee type is too long")
    private String feeType;

    private PaymentStatus paymentStatus;

    @PositiveOrZero(message = "Paid amount cannot be negative")
    private Double paidAmount;

    private LocalDate paymentDate;

    @Size(max = 100, message = "Transaction / receipt number is too long")
    private String transactionId;

    private String remarks;
}
