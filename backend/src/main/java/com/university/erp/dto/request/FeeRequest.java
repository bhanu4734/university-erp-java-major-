package com.university.erp.dto.request;

import com.university.erp.entity.enums.PaymentStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.time.LocalDate;

@Data
public class FeeRequest {

    @NotNull
    private Long studentId;

    @NotNull
    private Integer semester;

    @NotNull
    @Positive
    private Double amount;

    @NotNull
    private LocalDate dueDate;

    private String feeType;

    private PaymentStatus paymentStatus;

    private Double paidAmount;

    private LocalDate paymentDate;

    private String transactionId;

    private String remarks;
}
