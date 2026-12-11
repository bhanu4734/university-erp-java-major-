package com.university.erp.dto.response;

import com.university.erp.entity.enums.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FeeResponse {
    private Long id;
    private Long studentId;
    private String studentName;
    private String rollNumber;
    private Integer semester;
    private Double amount;
    private Double paidAmount;
    private LocalDate dueDate;
    private LocalDate paymentDate;
    private PaymentStatus paymentStatus;
    private String feeType;
    private String transactionId;
    private String remarks;
    private Double balance;
    /** ONLINE or OFFICE for the most recent successful payment, null if nothing paid. */
    private String lastPaymentChannel;
    private String lastPaymentMethod;
    private String department;
    private LocalDateTime createdAt;
}
