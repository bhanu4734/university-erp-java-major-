package com.university.erp.repository;

import com.university.erp.entity.Department;
import com.university.erp.entity.Faculty;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FacultyRepository extends JpaRepository<Faculty, Long> {

    Optional<Faculty> findByEmployeeId(String employeeId);

    boolean existsByEmployeeId(String employeeId);

    Optional<Faculty> findByUserId(Long userId);

    Page<Faculty> findByDepartment(Department department, Pageable pageable);

    long countByDepartment(Department department);

    @Query("SELECT f FROM Faculty f WHERE " +
           "LOWER(f.user.firstName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(f.user.lastName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(f.employeeId) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(f.user.email) LIKE LOWER(CONCAT('%', :search, '%'))")
    Page<Faculty> findBySearch(@Param("search") String search, Pageable pageable);
}
