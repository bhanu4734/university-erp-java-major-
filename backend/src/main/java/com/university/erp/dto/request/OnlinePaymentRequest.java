package com.university.erp.dto.request;

import com.university.erp.entity.enums.PaymentMethod;
import jakarta.validation.constraints.*;
import lombok.Data;

/**
 * A student's online payment through the demo gateway. Card details are validated and then
 * discarded: only a masked label (brand and last four digits) is stored.
 */
@Data
public class OnlinePaymentRequest {

    @NotNull(message = "Amount is required")
    @Positive(message = "Amount must be greater than 0")
    @DecimalMax(value = "99999999.99", message = "Amount is too large")
    private Double amount;

    @NotNull(message = "Choose a payment method")
    private PaymentMethod method;

    // UPI
    @Size(max = 60, message = "UPI ID is too long")
    private String upiId;

    // Card
    @Size(max = 23, message = "Card number is too long")
    private String cardNumber;
    @Size(max = 80, message = "Name on card is too long")
    private String cardName;
    @Size(max = 7, message = "Expiry must be MM/YY")
    private String cardExpiry;
    @Size(max = 4, message = "CVV is too long")
    private String cardCvv;

    // Net banking
    @Size(max = 60, message = "Bank name is too long")
    private String bank;
}
