package com.university.erp.repository;

import com.university.erp.entity.Submission;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SubmissionRepository extends JpaRepository<Submission, Long> {

    Optional<Submission> findByAssignmentIdAndStudentId(Long assignmentId, Long studentId);

    Page<Submission> findByAssignmentId(Long assignmentId, Pageable pageable);

    List<Submission> findByStudentId(Long studentId);

    boolean existsByAssignmentIdAndStudentId(Long assignmentId, Long studentId);

    @Query("SELECT COUNT(s) FROM Submission s WHERE s.assignment.id = :assignmentId")
    long countByAssignmentId(@Param("assignmentId") Long assignmentId);

    @Query("SELECT COUNT(s) FROM Submission s WHERE s.assignment.id = :assignmentId AND s.graded = false")
    long countUngradedByAssignment(@Param("assignmentId") Long assignmentId);

    @Query("SELECT s FROM Submission s WHERE s.student.id = :studentId AND s.graded = true ORDER BY s.createdAt DESC")
    List<Submission> findGradedByStudent(@Param("studentId") Long studentId);
}
