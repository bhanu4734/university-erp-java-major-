package com.university.erp.repository;

import com.university.erp.entity.BookIssue;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookIssueRepository extends JpaRepository<BookIssue, Long> {

    List<BookIssue> findByStudentIdAndReturned(Long studentId, boolean returned);

    List<BookIssue> findByStudentId(Long studentId);

    Optional<BookIssue> findByStudentIdAndBookIdAndReturned(Long studentId, Long bookId, boolean returned);

    Page<BookIssue> findByReturned(boolean returned, Pageable pageable);

    @Query("SELECT bi FROM BookIssue bi WHERE bi.returned = false AND bi.dueDate < :today")
    List<BookIssue> findOverdueIssues(@Param("today") LocalDate today);

    @Query("SELECT bi FROM BookIssue bi WHERE bi.student.id = :studentId AND bi.returned = false AND bi.dueDate < :today")
    List<BookIssue> findOverdueByStudent(@Param("studentId") Long studentId, @Param("today") LocalDate today);

    @Query("SELECT COUNT(bi) FROM BookIssue bi WHERE bi.student.id = :studentId AND bi.returned = false")
    long countActiveByStudent(@Param("studentId") Long studentId);

    @Query("SELECT COUNT(bi) FROM BookIssue bi WHERE bi.returned = false")
    long countAllActive();

    @Query("SELECT COUNT(bi) FROM BookIssue bi WHERE bi.book.id = :bookId AND bi.returned = false")
    long countActiveByBook(@Param("bookId") Long bookId);
}
