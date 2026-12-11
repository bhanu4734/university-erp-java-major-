package com.university.erp.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentSummaryResponse {
    private double collectedToday;
    private double collectedThisMonth;
    private double onlineThisMonth;
    private double officeThisMonth;
    private long successfulThisMonth;
    private long failedThisMonth;
    /** Amount collected per payment method (all time). */
    private Map<String, Double> byMethod;
    /** Number of successful payments per method (all time). */
    private Map<String, Long> countByMethod;
}
