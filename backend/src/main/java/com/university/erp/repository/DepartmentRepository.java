package com.university.erp.repository;

import com.university.erp.entity.Department;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DepartmentRepository extends JpaRepository<Department, Long> {

    Optional<Department> findByDepartmentName(String departmentName);

    boolean existsByDepartmentName(String departmentName);

    java.util.List<Department> findByActiveTrueOrderByDepartmentNameAsc();

    @Query("SELECT d FROM Department d WHERE " +
           "LOWER(d.departmentName) LIKE LOWER(CONCAT('%', :search, '%'))")
    Page<Department> findBySearch(@Param("search") String search, Pageable pageable);

    Page<Department> findByActive(boolean active, Pageable pageable);
}
