package com.university.erp.repository;

import com.university.erp.entity.Payment;
import com.university.erp.entity.enums.PaymentChannel;
import com.university.erp.entity.enums.PaymentMethod;
import com.university.erp.entity.enums.TransactionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByStudentIdOrderByPaidAtDesc(Long studentId);

    List<Payment> findByFeeIdOrderByPaidAtDesc(Long feeId);

    boolean existsByTransactionRef(String transactionRef);

    @Query("SELECT p FROM Payment p WHERE p.fee.id IN :feeIds AND p.status = " +
           "com.university.erp.entity.enums.TransactionStatus.SUCCESS ORDER BY p.paidAt DESC")
    List<Payment> findSuccessfulByFeeIds(@Param("feeIds") java.util.Collection<Long> feeIds);

    @Query("SELECT p FROM Payment p JOIN p.student s JOIN s.user u WHERE " +
           "(:channel IS NULL OR p.channel = :channel) AND " +
           "(:method IS NULL OR p.method = :method) AND " +
           "(:status IS NULL OR p.status = :status) AND " +
           "(:search = '' OR LOWER(u.firstName) LIKE :search OR LOWER(u.lastName) LIKE :search " +
           "  OR LOWER(s.rollNumber) LIKE :search OR LOWER(p.transactionRef) LIKE :search)")
    Page<Payment> search(@Param("channel") PaymentChannel channel,
                         @Param("method") PaymentMethod method,
                         @Param("status") TransactionStatus status,
                         @Param("search") String search,
                         Pageable pageable);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.status = " +
           "com.university.erp.entity.enums.TransactionStatus.SUCCESS AND p.paidAt >= :from")
    Double sumSuccessfulSince(@Param("from") LocalDateTime from);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.status = " +
           "com.university.erp.entity.enums.TransactionStatus.SUCCESS AND p.channel = :channel AND p.paidAt >= :from")
    Double sumSuccessfulByChannelSince(@Param("channel") PaymentChannel channel, @Param("from") LocalDateTime from);

    @Query("SELECT COUNT(p) FROM Payment p WHERE p.status = :status AND p.paidAt >= :from")
    long countByStatusSince(@Param("status") TransactionStatus status, @Param("from") LocalDateTime from);

    @Query("SELECT p.method, COALESCE(SUM(p.amount), 0), COUNT(p) FROM Payment p WHERE p.status = " +
           "com.university.erp.entity.enums.TransactionStatus.SUCCESS GROUP BY p.method")
    List<Object[]> sumByMethod();
}
