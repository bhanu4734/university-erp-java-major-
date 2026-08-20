package com.university.erp.repository;

import com.university.erp.entity.Department;
import com.university.erp.entity.Student;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {

    Optional<Student> findByRollNumber(String rollNumber);

    boolean existsByRollNumber(String rollNumber);

    Optional<Student> findByUserId(Long userId);

    Page<Student> findByDepartment(Department department, Pageable pageable);

    Page<Student> findBySemester(Integer semester, Pageable pageable);

    long countByDepartment(Department department);

    @Query("SELECT s FROM Student s WHERE " +
           "LOWER(s.user.firstName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(s.user.lastName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(s.rollNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(s.user.email) LIKE LOWER(CONCAT('%', :search, '%'))")
    Page<Student> findBySearch(@Param("search") String search, Pageable pageable);

    @Query("SELECT s FROM Student s WHERE " +
           "(:departmentId IS NULL OR s.department.id = :departmentId) AND " +
           "(:semester IS NULL OR s.semester = :semester)")
    Page<Student> findByFilters(@Param("departmentId") Long departmentId,
                                @Param("semester") Integer semester,
                                Pageable pageable);
}
