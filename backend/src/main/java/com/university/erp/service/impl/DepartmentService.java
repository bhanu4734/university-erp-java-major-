package com.university.erp.service.impl;

import com.university.erp.dto.request.DepartmentRequest;
import com.university.erp.dto.response.DepartmentResponse;
import com.university.erp.entity.Department;
import com.university.erp.exception.DuplicateResourceException;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.DepartmentRepository;
import com.university.erp.repository.FacultyRepository;
import com.university.erp.repository.StudentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;

    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        String name = request.getDepartmentName().trim();
        if (departmentRepository.existsByDepartmentName(name)) {
            throw new DuplicateResourceException("Department already exists: " + name);
        }

        Department department = Department.builder()
                .departmentName(name)
                .description(request.getDescription())
                .active(true)
                .build();

        departmentRepository.save(department);
        return toResponse(department);
    }

    @Transactional(readOnly = true)
    public Page<DepartmentResponse> getAll(String search, Pageable pageable) {
        if (search != null && !search.isBlank()) {
            return departmentRepository.findBySearch(search.trim(), pageable).map(this::toResponse);
        }
        return departmentRepository.findAll(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAllActive() {
        return departmentRepository.findByActiveTrueOrderByDepartmentNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DepartmentResponse getById(Long id) {
        return departmentRepository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Department", id));
    }

    @Transactional
    public DepartmentResponse update(Long id, DepartmentRequest request) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", id));

        // Renaming to an existing name used to hit the unique constraint -> HTTP 500
        String name = request.getDepartmentName().trim();
        if (!name.equals(department.getDepartmentName()) && departmentRepository.existsByDepartmentName(name)) {
            throw new DuplicateResourceException("Department already exists: " + name);
        }
        department.setDepartmentName(name);
        department.setDescription(request.getDescription());
        if (request.getActive() != null) department.setActive(request.getActive());
        departmentRepository.save(department);

        return toResponse(department);
    }

    @Transactional
    public void delete(Long id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", id));
        department.setActive(false);
        departmentRepository.save(department);
    }

    public DepartmentResponse toResponse(Department department) {
        return DepartmentResponse.builder()
                .id(department.getId())
                .departmentName(department.getDepartmentName())
                .description(department.getDescription())
                .active(department.isActive())
                .studentCount(studentRepository.countByDepartment(department))
                .facultyCount(facultyRepository.countByDepartment(department))
                .createdAt(department.getCreatedAt())
                .build();
    }
}
