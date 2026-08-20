package com.university.erp.service.impl;

import com.university.erp.dto.request.FacultyRequest;
import com.university.erp.dto.response.FacultyResponse;
import com.university.erp.entity.Department;
import com.university.erp.entity.Faculty;
import com.university.erp.entity.User;
import com.university.erp.entity.enums.Role;
import com.university.erp.exception.DuplicateResourceException;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.DepartmentRepository;
import com.university.erp.repository.FacultyRepository;
import com.university.erp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class FacultyService {

    private final FacultyRepository facultyRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public FacultyResponse create(FacultyRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email already registered: " + request.getEmail());
        }
        if (facultyRepository.existsByEmployeeId(request.getEmployeeId())) {
            throw new DuplicateResourceException("Employee ID already exists: " + request.getEmployeeId());
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", request.getDepartmentId()));

        String password = request.getPassword() != null ? request.getPassword() : "Faculty@123";

        User user = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(password))
                .phone(request.getPhone())
                .role(Role.FACULTY)
                .build();
        userRepository.save(user);

        Faculty faculty = Faculty.builder()
                .user(user)
                .employeeId(request.getEmployeeId())
                .department(department)
                .designation(request.getDesignation())
                .qualification(request.getQualification())
                .experience(request.getExperience())
                .build();
        facultyRepository.save(faculty);

        return toResponse(faculty);
    }

    @Transactional(readOnly = true)
    public Page<FacultyResponse> getAll(String search, Pageable pageable) {
        if (search != null && !search.isEmpty()) {
            return facultyRepository.findBySearch(search, pageable).map(this::toResponse);
        }
        return facultyRepository.findAll(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public FacultyResponse getById(Long id) {
        return facultyRepository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty", id));
    }

    @Transactional(readOnly = true)
    public FacultyResponse getByUserId(Long userId) {
        return facultyRepository.findByUserId(userId)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found for user: " + userId));
    }

    @Transactional
    public FacultyResponse update(Long id, FacultyRequest request) {
        Faculty faculty = facultyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty", id));

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", request.getDepartmentId()));

        User user = faculty.getUser();
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setPhone(request.getPhone());
        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        userRepository.save(user);

        faculty.setDepartment(department);
        faculty.setDesignation(request.getDesignation());
        faculty.setQualification(request.getQualification());
        faculty.setExperience(request.getExperience());
        facultyRepository.save(faculty);

        return toResponse(faculty);
    }

    @Transactional
    public void delete(Long id) {
        Faculty faculty = facultyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty", id));
        facultyRepository.delete(faculty);
    }

    public FacultyResponse toResponse(Faculty faculty) {
        return FacultyResponse.builder()
                .id(faculty.getId())
                .userId(faculty.getUser().getId())
                .firstName(faculty.getUser().getFirstName())
                .lastName(faculty.getUser().getLastName())
                .email(faculty.getUser().getEmail())
                .phone(faculty.getUser().getPhone())
                .employeeId(faculty.getEmployeeId())
                .departmentId(faculty.getDepartment() != null ? faculty.getDepartment().getId() : null)
                .departmentName(faculty.getDepartment() != null ? faculty.getDepartment().getDepartmentName() : null)
                .designation(faculty.getDesignation())
                .qualification(faculty.getQualification())
                .experience(faculty.getExperience())
                .createdAt(faculty.getCreatedAt())
                .build();
    }
}
