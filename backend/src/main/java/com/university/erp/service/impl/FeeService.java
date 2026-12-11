package com.university.erp.service.impl;

import com.university.erp.dto.request.FeeRequest;
import com.university.erp.dto.response.FeeResponse;
import com.university.erp.entity.Fee;
import com.university.erp.entity.Payment;
import com.university.erp.entity.Student;
import com.university.erp.entity.enums.PaymentMethod;
import com.university.erp.entity.enums.PaymentStatus;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.FeeRepository;
import com.university.erp.repository.StudentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class FeeService {

    private final FeeRepository feeRepository;
    private final StudentRepository studentRepository;
    private final PaymentService paymentService;
    private final com.university.erp.repository.PaymentRepository paymentRepository;

    @Transactional
    public FeeResponse create(FeeRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student", request.getStudentId()));

        Fee fee = Fee.builder().student(student).build();
        applyRequest(fee, request);

        feeRepository.save(fee);
        return toResponse(fee);
    }

    @Transactional(readOnly = true)
    public Page<FeeResponse> getAll(PaymentStatus status, String search, Pageable pageable) {
        String term = search == null || search.isBlank() ? "" : "%" + search.trim().toLowerCase() + "%";
        return withPaymentInfo(feeRepository.search(status, term, pageable).map(this::toResponse));
    }

    /** Adds how each fee was last paid (online by the student, or at the office). */
    private Page<FeeResponse> withPaymentInfo(Page<FeeResponse> page) {
        var ids = page.getContent().stream().map(FeeResponse::getId).toList();
        if (ids.isEmpty()) return page;
        java.util.Map<Long, Payment> latest = new java.util.HashMap<>();
        paymentRepository.findSuccessfulByFeeIds(ids).forEach(p -> latest.putIfAbsent(p.getFee().getId(), p));
        page.getContent().forEach(r -> {
            Payment p = latest.get(r.getId());
            if (p != null) {
                r.setLastPaymentChannel(p.getChannel().name());
                r.setLastPaymentMethod(p.getMethod().name());
            }
        });
        return page;
    }

    @Transactional(readOnly = true)
    public List<FeeResponse> getByStudent(Long studentId) {
        List<FeeResponse> fees = feeRepository.findByStudentId(studentId).stream().map(this::toResponse).toList();
        return withPaymentInfo(new org.springframework.data.domain.PageImpl<>(fees)).getContent();
    }

    @Transactional(readOnly = true)
    public FeeResponse getById(Long id) {
        return feeRepository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Fee", id));
    }

    @Transactional
    public FeeResponse update(Long id, FeeRequest request) {
        Fee fee = feeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Fee", id));

        if (request.getStudentId() != null && !request.getStudentId().equals(fee.getStudent().getId())) {
            Student student = studentRepository.findById(request.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Student", request.getStudentId()));
            fee.setStudent(student);
        }
        // Previously semester/feeType were ignored and a missing status set NULL on a
        // NOT NULL column (HTTP 500).
        applyRequest(fee, request);
        feeRepository.save(fee);
        return toResponse(fee);
    }

    /**
     * Records full settlement of a fee. Only the accounts office (ADMIN) may do this, after the
     * payment has actually been received; students only view their dues and receipts.
     */
    @Transactional
    public FeeResponse markAsPaid(Long id, String transactionId, PaymentMethod method) {
        Fee fee = feeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Fee", id));
        if (fee.getPaymentStatus() == PaymentStatus.PAID) {
            throw new IllegalArgumentException("This fee has already been paid");
        }
        if (fee.getPaymentStatus() == PaymentStatus.WAIVED) {
            throw new IllegalArgumentException("This fee has been waived and does not need payment");
        }
        // The remaining balance goes into the payment ledger as an office payment
        double balance = PaymentService.balanceOf(fee);
        Payment payment = paymentService.recordOfficePayment(fee, balance, method, transactionId);

        fee.setPaymentStatus(PaymentStatus.PAID);
        fee.setPaidAmount(fee.getAmount());
        fee.setPaymentDate(java.time.LocalDate.now());
        fee.setTransactionId(payment.getTransactionRef());
        feeRepository.save(fee);
        return toResponse(fee);
    }

    /** Daily at 00:05, and once at start-up: unpaid fees past their due date become OVERDUE. */
    @Scheduled(cron = "0 5 0 * * *")
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void markOverdueFees() {
        List<Fee> overdue = feeRepository.findOverdueFees();
        overdue.forEach(f -> f.setPaymentStatus(PaymentStatus.OVERDUE));
        feeRepository.saveAll(overdue);
        if (!overdue.isEmpty()) log.info("Marked {} fee record(s) as OVERDUE", overdue.size());
    }

    @Transactional
    public void delete(Long id) {
        if (!feeRepository.existsById(id)) throw new ResourceNotFoundException("Fee", id);
        feeRepository.deleteById(id);
    }

    private void applyRequest(Fee fee, FeeRequest request) {
        PaymentStatus status = request.getPaymentStatus() != null
                ? request.getPaymentStatus()
                : (fee.getPaymentStatus() != null ? fee.getPaymentStatus() : PaymentStatus.PENDING);

        Double paid = request.getPaidAmount();
        if (paid != null && paid > request.getAmount()) {
            throw new IllegalArgumentException("Paid amount cannot exceed the fee amount");
        }
        LocalDate paymentDate = request.getPaymentDate();
        if (status == PaymentStatus.PAID) {
            // Marking PAID without a paid amount/date used to leave them empty
            if (paid == null) paid = request.getAmount();
            if (paymentDate == null) paymentDate = LocalDate.now();
        } else if (status == PaymentStatus.PARTIAL) {
            if (paid == null || paid <= 0 || paid >= request.getAmount()) {
                throw new IllegalArgumentException("A partial payment needs a paid amount between 0 and the fee amount");
            }
            if (paymentDate == null) paymentDate = LocalDate.now();
        } else if (status == PaymentStatus.PENDING || status == PaymentStatus.OVERDUE) {
            paid = null;
            paymentDate = null;
        }
        if (paymentDate != null && paymentDate.isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Payment date cannot be in the future");
        }
        // A pending fee whose due date has already passed is overdue
        if (status == PaymentStatus.PENDING && request.getDueDate().isBefore(LocalDate.now())) {
            status = PaymentStatus.OVERDUE;
        } else if (status == PaymentStatus.OVERDUE && !request.getDueDate().isBefore(LocalDate.now())) {
            // Due date extended: no longer overdue
            status = PaymentStatus.PENDING;
        }

        fee.setSemester(request.getSemester());
        fee.setAmount(request.getAmount());
        fee.setDueDate(request.getDueDate());
        fee.setFeeType(request.getFeeType());
        fee.setPaymentStatus(status);
        fee.setPaidAmount(paid);
        fee.setPaymentDate(paymentDate);
        fee.setTransactionId(request.getTransactionId() != null && !request.getTransactionId().isBlank()
                ? request.getTransactionId().trim() : null);
        fee.setRemarks(request.getRemarks());
    }

    private FeeResponse toResponse(Fee f) {
        return FeeResponse.builder()
                .id(f.getId())
                .studentId(f.getStudent().getId())
                .studentName(f.getStudent().getUser().getFirstName() + " " + f.getStudent().getUser().getLastName())
                .rollNumber(f.getStudent().getRollNumber())
                .semester(f.getSemester())
                .amount(f.getAmount())
                .paidAmount(f.getPaidAmount())
                .dueDate(f.getDueDate())
                .paymentDate(f.getPaymentDate())
                .paymentStatus(f.getPaymentStatus())
                .feeType(f.getFeeType())
                .transactionId(f.getTransactionId())
                .remarks(f.getRemarks())
                .balance(PaymentService.balanceOf(f))
                .department(f.getStudent().getDepartment() != null
                        ? f.getStudent().getDepartment().getDepartmentName() : null)
                .createdAt(f.getCreatedAt())
                .build();
    }
}
