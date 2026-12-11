package com.university.erp.service.impl;

import com.university.erp.dto.request.OnlinePaymentRequest;
import com.university.erp.dto.response.PaymentResponse;
import com.university.erp.dto.response.PaymentSummaryResponse;
import com.university.erp.entity.Fee;
import com.university.erp.entity.Payment;
import com.university.erp.entity.Student;
import com.university.erp.entity.enums.PaymentChannel;
import com.university.erp.entity.enums.PaymentMethod;
import com.university.erp.entity.enums.PaymentStatus;
import com.university.erp.entity.enums.TransactionStatus;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.FeeRepository;
import com.university.erp.repository.PaymentRepository;
import com.university.erp.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Fee payments. Students pay online through a built-in <b>demo</b> gateway: no money moves and
 * no external service is called. The gateway validates the details the way a real one would,
 * records the attempt in the payment ledger and settles the fee. Admin-recorded office payments
 * go into the same ledger, so the Accounts Office sees every payment in one place.
 *
 * <p>Demo failure triggers, to show a declined payment: UPI ID {@code failure@upi} or card
 * number {@code 4000 0000 0000 0002}.
 */
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final FeeRepository feeRepository;
    private final CurrentUserService currentUserService;

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final DateTimeFormatter REF_DATE = DateTimeFormatter.ofPattern("yyMMdd");
    private static final Pattern UPI_ID = Pattern.compile("^[a-zA-Z0-9._-]{2,49}@[a-zA-Z][a-zA-Z0-9]{1,20}$");
    private static final String FAIL_UPI = "failure@upi";
    private static final String FAIL_CARD = "4000000000000002";
    public static final Set<String> BANKS = Set.of(
            "State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank", "Kotak Mahindra Bank",
            "Punjab National Bank", "Bank of Baroda", "Canara Bank", "Union Bank of India", "Yes Bank");

    // ── Student: pay online ─────────────────────────────────────────────────

    /**
     * Pays (all or part of) one of the current student's fees. A declined attempt is still
     * recorded, with status FAILED, and the fee is left unchanged.
     */
    @Transactional
    public PaymentResponse payOnline(Long feeId, OnlinePaymentRequest request) {
        Student student = currentUserService.getCurrentStudent();
        Fee fee = feeRepository.findById(feeId)
                .orElseThrow(() -> new ResourceNotFoundException("Fee", feeId));
        if (!fee.getStudent().getId().equals(student.getId())) {
            throw new AccessDeniedException("You can only pay your own fees");
        }
        if (fee.getPaymentStatus() == PaymentStatus.PAID) {
            throw new IllegalArgumentException("This fee has already been paid");
        }
        if (fee.getPaymentStatus() == PaymentStatus.WAIVED) {
            throw new IllegalArgumentException("This fee has been waived and does not need payment");
        }

        double balance = balanceOf(fee);
        double amount = round2(request.getAmount());
        if (amount > balance + 0.001) {
            throw new IllegalArgumentException("You cannot pay more than the balance of " + rupees(balance));
        }
        double minimum = Math.min(balance, 500);
        if (amount < minimum - 0.001) {
            throw new IllegalArgumentException("The minimum online payment is " + rupees(minimum));
        }
        if (request.getMethod() == null || !isOnlineMethod(request.getMethod())) {
            throw new IllegalArgumentException("Choose UPI, card or net banking");
        }

        String payerDetail = validateAndDescribe(request);
        String declineReason = demoDeclineReason(request);

        Payment payment = Payment.builder()
                .fee(fee)
                .student(student)
                .amount(amount)
                .method(request.getMethod())
                .channel(PaymentChannel.ONLINE)
                .status(declineReason == null ? TransactionStatus.SUCCESS : TransactionStatus.FAILED)
                .transactionRef(newReference())
                .payerDetail(payerDetail)
                .failureReason(declineReason)
                .paidAt(LocalDateTime.now())
                .build();

        if (declineReason == null) applyToFee(fee, amount, payment.getTransactionRef());
        paymentRepository.save(payment);
        return toResponse(payment);
    }

    // ── Admin: office payment (used by FeeService.markAsPaid) ───────────────

    /** Records the settlement of a fee's remaining balance at the Accounts Office. */
    @Transactional
    public Payment recordOfficePayment(Fee fee, double amount, PaymentMethod method, String reference) {
        String ref = reference != null && !reference.isBlank() ? reference.trim() : newReference();
        if (paymentRepository.existsByTransactionRef(ref)) {
            throw new IllegalArgumentException("Receipt / transaction number " + ref + " is already used");
        }
        Payment payment = Payment.builder()
                .fee(fee)
                .student(fee.getStudent())
                .amount(round2(amount))
                .method(method != null ? method : PaymentMethod.CASH)
                .channel(PaymentChannel.OFFICE)
                .status(TransactionStatus.SUCCESS)
                .transactionRef(ref)
                .payerDetail("Accounts Office")
                .paidAt(LocalDateTime.now())
                .build();
        return paymentRepository.save(payment);
    }

    // ── Queries ─────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public Page<PaymentResponse> getAll(PaymentChannel channel, PaymentMethod method, TransactionStatus status,
                                        String search, Pageable pageable) {
        String term = search == null || search.isBlank() ? "" : "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
        return paymentRepository.search(channel, method, status, term, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getMy() {
        Student student = currentUserService.getCurrentStudent();
        return paymentRepository.findByStudentIdOrderByPaidAtDesc(student.getId()).stream()
                .map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getByFee(Long feeId) {
        Fee fee = feeRepository.findById(feeId).orElseThrow(() -> new ResourceNotFoundException("Fee", feeId));
        currentUserService.assertStudentAccess(fee.getStudent().getId());
        return paymentRepository.findByFeeIdOrderByPaidAtDesc(feeId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PaymentResponse getById(Long id) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment", id));
        currentUserService.assertStudentAccess(payment.getStudent().getId());
        return toResponse(payment);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getRecent(int limit) {
        return paymentRepository.search(null, null, TransactionStatus.SUCCESS, "",
                        org.springframework.data.domain.PageRequest.of(0, limit,
                                org.springframework.data.domain.Sort.by("paidAt").descending()))
                .map(this::toResponse).getContent();
    }

    @Transactional(readOnly = true)
    public PaymentSummaryResponse getSummary() {
        LocalDateTime today = LocalDate.now().atStartOfDay();
        LocalDateTime monthStart = YearMonth.now().atDay(1).atStartOfDay();

        Map<String, Double> byMethod = new LinkedHashMap<>();
        Map<String, Long> countByMethod = new LinkedHashMap<>();
        for (Object[] row : paymentRepository.sumByMethod()) {
            String key = ((PaymentMethod) row[0]).name();
            byMethod.put(key, ((Number) row[1]).doubleValue());
            countByMethod.put(key, ((Number) row[2]).longValue());
        }

        return PaymentSummaryResponse.builder()
                .collectedToday(paymentRepository.sumSuccessfulSince(today))
                .collectedThisMonth(paymentRepository.sumSuccessfulSince(monthStart))
                .onlineThisMonth(paymentRepository.sumSuccessfulByChannelSince(PaymentChannel.ONLINE, monthStart))
                .officeThisMonth(paymentRepository.sumSuccessfulByChannelSince(PaymentChannel.OFFICE, monthStart))
                .successfulThisMonth(paymentRepository.countByStatusSince(TransactionStatus.SUCCESS, monthStart))
                .failedThisMonth(paymentRepository.countByStatusSince(TransactionStatus.FAILED, monthStart))
                .byMethod(byMethod)
                .countByMethod(countByMethod)
                .build();
    }

    // ── Helpers ─────────────────────────────────────────────────────────────

    static double balanceOf(Fee fee) {
        if (fee.getPaymentStatus() == PaymentStatus.WAIVED) return 0;
        double paid = fee.getPaidAmount() != null ? fee.getPaidAmount() : 0;
        return round2(Math.max(fee.getAmount() - paid, 0));
    }

    private static void applyToFee(Fee fee, double amount, String reference) {
        double paid = round2((fee.getPaidAmount() != null ? fee.getPaidAmount() : 0) + amount);
        fee.setPaidAmount(paid);
        fee.setPaymentStatus(paid + 0.001 >= fee.getAmount() ? PaymentStatus.PAID : PaymentStatus.PARTIAL);
        fee.setPaymentDate(LocalDate.now());
        fee.setTransactionId(reference);
    }

    private static boolean isOnlineMethod(PaymentMethod m) {
        return m == PaymentMethod.UPI || m == PaymentMethod.CARD || m == PaymentMethod.NET_BANKING;
    }

    /** Validates the method details and returns the masked label to store. */
    private static String validateAndDescribe(OnlinePaymentRequest r) {
        switch (r.getMethod()) {
            case UPI -> {
                String upi = r.getUpiId() == null ? "" : r.getUpiId().trim();
                if (!UPI_ID.matcher(upi).matches()) {
                    throw new IllegalArgumentException("Enter a valid UPI ID, for example name@okbank");
                }
                return "UPI · " + upi.toLowerCase(Locale.ROOT);
            }
            case CARD -> {
                String digits = r.getCardNumber() == null ? "" : r.getCardNumber().replaceAll("[\\s-]", "");
                if (!digits.matches("\\d{13,19}") || !luhn(digits)) {
                    throw new IllegalArgumentException("Enter a valid card number");
                }
                if (r.getCardName() == null || r.getCardName().isBlank()) {
                    throw new IllegalArgumentException("Enter the name on the card");
                }
                validateExpiry(r.getCardExpiry());
                if (r.getCardCvv() == null || !r.getCardCvv().matches("\\d{3,4}")) {
                    throw new IllegalArgumentException("Enter the 3-digit CVV");
                }
                return cardBrand(digits) + " •••• " + digits.substring(digits.length() - 4);
            }
            case NET_BANKING -> {
                if (r.getBank() == null || !BANKS.contains(r.getBank())) {
                    throw new IllegalArgumentException("Choose your bank");
                }
                return "Net banking · " + r.getBank();
            }
            default -> throw new IllegalArgumentException("Unsupported payment method");
        }
    }

    private static String demoDeclineReason(OnlinePaymentRequest r) {
        if (r.getMethod() == PaymentMethod.UPI && FAIL_UPI.equalsIgnoreCase(r.getUpiId().trim())) {
            return "Declined by the UPI app (demo failure)";
        }
        if (r.getMethod() == PaymentMethod.CARD && FAIL_CARD.equals(r.getCardNumber().replaceAll("[\\s-]", ""))) {
            return "Card declined by the issuing bank (demo failure)";
        }
        return null;
    }

    private static void validateExpiry(String expiry) {
        if (expiry == null || !expiry.trim().matches("(0[1-9]|1[0-2])/\\d{2}")) {
            throw new IllegalArgumentException("Enter the expiry as MM/YY");
        }
        String[] parts = expiry.trim().split("/");
        YearMonth exp = YearMonth.of(2000 + Integer.parseInt(parts[1]), Integer.parseInt(parts[0]));
        if (exp.isBefore(YearMonth.now())) throw new IllegalArgumentException("This card has expired");
    }

    private static boolean luhn(String digits) {
        int sum = 0;
        boolean dbl = false;
        for (int i = digits.length() - 1; i >= 0; i--) {
            int d = digits.charAt(i) - '0';
            if (dbl) { d *= 2; if (d > 9) d -= 9; }
            sum += d;
            dbl = !dbl;
        }
        return sum % 10 == 0;
    }

    private static String cardBrand(String digits) {
        if (digits.startsWith("4")) return "Visa";
        if (digits.matches("^(5[1-5]|2[2-7]).*")) return "Mastercard";
        if (digits.matches("^(60|65|81|82|508).*")) return "RuPay";
        if (digits.matches("^3[47].*")) return "Amex";
        return "Card";
    }

    private String newReference() {
        String ref;
        do {
            ref = "UERP" + LocalDate.now().format(REF_DATE) + String.format("%08d", RANDOM.nextInt(100_000_000));
        } while (paymentRepository.existsByTransactionRef(ref));
        return ref;
    }

    private static double round2(double v) {
        return Math.round(v * 100) / 100.0;
    }

    private static String rupees(double v) {
        return "₹" + String.format(Locale.ENGLISH, "%,.2f", v);
    }

    PaymentResponse toResponse(Payment p) {
        Fee f = p.getFee();
        Student s = p.getStudent();
        return PaymentResponse.builder()
                .id(p.getId())
                .transactionRef(p.getTransactionRef())
                .amount(p.getAmount())
                .method(p.getMethod())
                .channel(p.getChannel())
                .status(p.getStatus())
                .payerDetail(p.getPayerDetail())
                .failureReason(p.getFailureReason())
                .paidAt(p.getPaidAt())
                .feeId(f.getId())
                .feeType(f.getFeeType())
                .semester(f.getSemester())
                .feeAmount(f.getAmount())
                .feePaidAmount(f.getPaidAmount())
                .feeBalance(balanceOf(f))
                .feeStatus(f.getPaymentStatus())
                .studentId(s.getId())
                .studentName(s.getUser().getFirstName() + " " + s.getUser().getLastName())
                .rollNumber(s.getRollNumber())
                .department(s.getDepartment() != null ? s.getDepartment().getDepartmentName() : null)
                .email(s.getUser().getEmail())
                .build();
    }
}
