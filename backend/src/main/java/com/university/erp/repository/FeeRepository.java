package com.university.erp.repository;

import com.university.erp.entity.Fee;
import com.university.erp.entity.enums.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FeeRepository extends JpaRepository<Fee, Long> {

    List<Fee> findByStudentId(Long studentId);

    Page<Fee> findByPaymentStatus(PaymentStatus status, Pageable pageable);

    List<Fee> findByStudentIdAndSemester(Long studentId, Integer semester);

    // Count partial payments too (previously only fully PAID records were summed).
    @Query("SELECT SUM(COALESCE(f.paidAmount, 0)) FROM Fee f WHERE f.paymentStatus IN " +
           "(com.university.erp.entity.enums.PaymentStatus.PAID, com.university.erp.entity.enums.PaymentStatus.PARTIAL)")
    Double getTotalCollected();

    @Query("SELECT SUM(f.amount - COALESCE(f.paidAmount, 0)) FROM Fee f WHERE f.paymentStatus IN " +
           "(com.university.erp.entity.enums.PaymentStatus.PENDING, com.university.erp.entity.enums.PaymentStatus.OVERDUE, " +
           "com.university.erp.entity.enums.PaymentStatus.PARTIAL)")
    Double getTotalPending();

    @Query("SELECT COUNT(f) FROM Fee f WHERE f.student.id = :studentId AND " +
           "f.paymentStatus = com.university.erp.entity.enums.PaymentStatus.PENDING")
    long countPendingByStudent(@Param("studentId") Long studentId);

    @Query("SELECT f FROM Fee f WHERE f.dueDate < CURRENT_DATE AND " +
           "f.paymentStatus = com.university.erp.entity.enums.PaymentStatus.PENDING")
    List<Fee> findOverdueFees();

    @Query("SELECT f.paymentDate, COALESCE(f.paidAmount, 0) FROM Fee f WHERE f.paymentDate >= :from AND " +
           "f.paymentStatus IN (com.university.erp.entity.enums.PaymentStatus.PAID, " +
           "com.university.erp.entity.enums.PaymentStatus.PARTIAL)")
    List<Object[]> findPaymentsSince(@Param("from") java.time.LocalDate from);

    @Query("SELECT MONTH(f.paymentDate), SUM(f.amount) FROM Fee f WHERE f.paymentStatus = 'PAID' " +
           "AND YEAR(f.paymentDate) = :year GROUP BY MONTH(f.paymentDate)")
    List<Object[]> getMonthlyCollection(@Param("year") int year);
}
