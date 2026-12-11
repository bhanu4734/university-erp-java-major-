package com.university.erp.dto.response;

import com.university.erp.entity.enums.PaymentChannel;
import com.university.erp.entity.enums.PaymentMethod;
import com.university.erp.entity.enums.PaymentStatus;
import com.university.erp.entity.enums.TransactionStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentResponse {
    private Long id;
    private String transactionRef;
    private Double amount;
    private PaymentMethod method;
    private PaymentChannel channel;
    private TransactionStatus status;
    private String payerDetail;
    private String failureReason;
    private LocalDateTime paidAt;

    // Fee the payment was made against
    private Long feeId;
    private String feeType;
    private Integer semester;
    private Double feeAmount;
    private Double feePaidAmount;
    private Double feeBalance;
    private PaymentStatus feeStatus;

    // Student
    private Long studentId;
    private String studentName;
    private String rollNumber;
    private String department;
    private String email;
}
