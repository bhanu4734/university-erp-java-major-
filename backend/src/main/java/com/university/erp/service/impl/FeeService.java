package com.university.erp.service.impl;

import com.university.erp.dto.request.FeeRequest;
import com.university.erp.dto.response.FeeResponse;
import com.university.erp.entity.Fee;
import com.university.erp.entity.Student;
import com.university.erp.entity.enums.PaymentStatus;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.FeeRepository;
import com.university.erp.repository.StudentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FeeService {

    private final FeeRepository feeRepository;
    private final StudentRepository studentRepository;

    @Transactional
    public FeeResponse create(FeeRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student", request.getStudentId()));

        Fee fee = Fee.builder()
                .student(student)
                .semester(request.getSemester())
                .amount(request.getAmount())
                .dueDate(request.getDueDate())
                .feeType(request.getFeeType())
                .paymentStatus(request.getPaymentStatus() != null ? request.getPaymentStatus() : PaymentStatus.PENDING)
                .paidAmount(request.getPaidAmount())
                .paymentDate(request.getPaymentDate())
                .transactionId(request.getTransactionId())
                .remarks(request.getRemarks())
                .build();

        feeRepository.save(fee);
        return toResponse(fee);
    }

    @Transactional(readOnly = true)
    public Page<FeeResponse> getAll(PaymentStatus status, Pageable pageable) {
        if (status != null) return feeRepository.findByPaymentStatus(status, pageable).map(this::toResponse);
        return feeRepository.findAll(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<FeeResponse> getByStudent(Long studentId) {
        return feeRepository.findByStudentId(studentId).stream().map(this::toResponse).toList();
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

        fee.setAmount(request.getAmount());
        fee.setDueDate(request.getDueDate());
        fee.setPaymentStatus(request.getPaymentStatus());
        fee.setPaidAmount(request.getPaidAmount());
        fee.setPaymentDate(request.getPaymentDate());
        fee.setTransactionId(request.getTransactionId());
        fee.setRemarks(request.getRemarks());
        feeRepository.save(fee);
        return toResponse(fee);
    }

    @Transactional
    public FeeResponse markAsPaid(Long id, String transactionId) {
        Fee fee = feeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Fee", id));
        fee.setPaymentStatus(PaymentStatus.PAID);
        fee.setPaidAmount(fee.getAmount());
        fee.setPaymentDate(java.time.LocalDate.now());
        fee.setTransactionId(transactionId);
        feeRepository.save(fee);
        return toResponse(fee);
    }

    @Transactional
    public void delete(Long id) {
        if (!feeRepository.existsById(id)) throw new ResourceNotFoundException("Fee", id);
        feeRepository.deleteById(id);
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
                .createdAt(f.getCreatedAt())
                .build();
    }
}
