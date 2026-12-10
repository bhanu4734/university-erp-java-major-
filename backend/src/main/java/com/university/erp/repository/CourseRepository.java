package com.university.erp.repository;

import com.university.erp.entity.Course;
import com.university.erp.entity.Department;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {

    Optional<Course> findByCourseCode(String courseCode);

    boolean existsByCourseCode(String courseCode);

    long countByActiveTrue();

    List<Course> findBySemester(Integer semester);

    List<Course> findBySemesterAndActiveTrue(Integer semester);

    Page<Course> findByDepartment(Department department, Pageable pageable);

    @Query("SELECT c FROM Course c WHERE " +
           "LOWER(c.courseCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(c.courseName) LIKE LOWER(CONCAT('%', :search, '%'))")
    Page<Course> findBySearch(@Param("search") String search, Pageable pageable);

    @Query("SELECT c FROM Course c WHERE " +
           "(:departmentId IS NULL OR c.department.id = :departmentId) AND " +
           "(:semester IS NULL OR c.semester = :semester)")
    Page<Course> findByFilters(@Param("departmentId") Long departmentId,
                               @Param("semester") Integer semester,
                               Pageable pageable);
}
