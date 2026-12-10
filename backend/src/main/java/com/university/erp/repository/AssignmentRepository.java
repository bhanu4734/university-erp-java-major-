package com.university.erp.repository;

import com.university.erp.entity.Assignment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface AssignmentRepository extends JpaRepository<Assignment, Long> {

    Page<Assignment> findByFacultyId(Long facultyId, Pageable pageable);

    Page<Assignment> findByCourseId(Long courseId, Pageable pageable);

    List<Assignment> findByCourseIdAndActive(Long courseId, boolean active);

    @Query("SELECT a FROM Assignment a WHERE a.course.id IN :courseIds AND a.active = true ORDER BY a.dueDate ASC")
    List<Assignment> findActiveByCourseIds(@Param("courseIds") java.util.Collection<Long> courseIds);

    @Query("SELECT a FROM Assignment a WHERE a.course.id IN :courseIds AND a.dueDate >= :today AND a.active = true ORDER BY a.dueDate ASC")
    List<Assignment> findUpcomingByCourseIds(@Param("courseIds") java.util.Collection<Long> courseIds,
                                             @Param("today") LocalDate today);

    @Query("SELECT a FROM Assignment a WHERE a.dueDate >= :today AND a.active = true ORDER BY a.dueDate ASC")
    List<Assignment> findUpcomingAssignments(@Param("today") LocalDate today);

    @Query("SELECT a FROM Assignment a WHERE a.faculty.id = :facultyId AND a.dueDate >= :today ORDER BY a.dueDate")
    List<Assignment> findUpcomingByFaculty(@Param("facultyId") Long facultyId, @Param("today") LocalDate today);

    @Query("SELECT COUNT(a) FROM Assignment a WHERE a.faculty.id = :facultyId AND a.active = true")
    long countActiveByFaculty(@Param("facultyId") Long facultyId);
}
