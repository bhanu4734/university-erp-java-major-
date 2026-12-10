package com.university.erp.repository;

import com.university.erp.entity.StudentCourse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StudentCourseRepository extends JpaRepository<StudentCourse, Long> {
    List<StudentCourse> findByStudentId(Long studentId);
    List<StudentCourse> findByCourseId(Long courseId);
    boolean existsByStudentIdAndCourseId(Long studentId, Long courseId);
    long countByStudentId(Long studentId);
    long countByCourseId(Long courseId);
    List<StudentCourse> findByFacultyId(Long facultyId);
    boolean existsByFacultyIdAndCourseId(Long facultyId, Long courseId);
    long countByFacultyId(Long facultyId);
    Optional<StudentCourse> findByStudentIdAndCourseId(Long studentId, Long courseId);
}
