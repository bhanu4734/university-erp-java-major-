package com.university.erp.repository;

import com.university.erp.entity.Marks;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MarksRepository extends JpaRepository<Marks, Long> {

    Optional<Marks> findByStudentIdAndCourseId(Long studentId, Long courseId);

    List<Marks> findByStudentId(Long studentId);

    List<Marks> findByCourseId(Long courseId);

    List<Marks> findByStudentIdAndSemester(Long studentId, Integer semester);

    Page<Marks> findByCourseId(Long courseId, Pageable pageable);

    @Query("SELECT AVG(m.totalMarks) FROM Marks m WHERE m.course.id = :courseId")
    Double getAverageMarksByCourse(@Param("courseId") Long courseId);

    @Query("SELECT m.grade, COUNT(m) FROM Marks m WHERE m.course.id = :courseId GROUP BY m.grade")
    List<Object[]> getGradeDistributionByCourse(@Param("courseId") Long courseId);

    @Query("SELECT m FROM Marks m WHERE m.student.id = :studentId ORDER BY m.semester, m.course.courseName")
    List<Marks> findByStudentIdOrderBySemester(@Param("studentId") Long studentId);
}
