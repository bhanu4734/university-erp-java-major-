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

    @Query("SELECT SUM(f.amount) FROM Fee f WHERE f.paymentStatus = 'PAID'")
    Double getTotalCollected();

    @Query("SELECT SUM(f.amount) FROM Fee f WHERE f.paymentStatus = 'PENDING' OR f.paymentStatus = 'OVERDUE'")
    Double getTotalPending();

    @Query("SELECT COUNT(f) FROM Fee f WHERE f.student.id = :studentId AND f.paymentStatus = 'PENDING'")
    long countPendingByStudent(@Param("studentId") Long studentId);

    @Query("SELECT f FROM Fee f WHERE f.dueDate < CURRENT_DATE AND f.paymentStatus = 'PENDING'")
    List<Fee> findOverdueFees();

    @Query("SELECT MONTH(f.paymentDate), SUM(f.amount) FROM Fee f WHERE f.paymentStatus = 'PAID' " +
           "AND YEAR(f.paymentDate) = :year GROUP BY MONTH(f.paymentDate)")
    List<Object[]> getMonthlyCollection(@Param("year") int year);
}
