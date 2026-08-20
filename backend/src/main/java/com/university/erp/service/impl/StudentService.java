package com.university.erp.service.impl;

import com.university.erp.dto.request.StudentRequest;
import com.university.erp.dto.response.StudentResponse;
import com.university.erp.entity.Department;
import com.university.erp.entity.Student;
import com.university.erp.entity.User;
import com.university.erp.entity.enums.Role;
import com.university.erp.exception.DuplicateResourceException;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.DepartmentRepository;
import com.university.erp.repository.StudentRepository;
import com.university.erp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import com.university.erp.repository.StudentCourseRepository;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class StudentService {

    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final StudentCourseRepository studentCourseRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public StudentResponse create(StudentRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email already registered: " + request.getEmail());
        }
        if (studentRepository.existsByRollNumber(request.getRollNumber())) {
            throw new DuplicateResourceException("Roll number already exists: " + request.getRollNumber());
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", request.getDepartmentId()));

        String password = request.getPassword() != null ? request.getPassword() : "Student@123";

        User user = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(password))
                .phone(request.getPhone())
                .role(Role.STUDENT)
                .build();
        userRepository.save(user);

        Student student = Student.builder()
                .user(user)
                .rollNumber(request.getRollNumber())
                .department(department)
                .semester(request.getSemester())
                .section(request.getSection())
                .admissionYear(request.getAdmissionYear())
                .guardianName(request.getGuardianName())
                .guardianPhone(request.getGuardianPhone())
                .build();
        studentRepository.save(student);

        return toResponse(student);
    }

    @Transactional(readOnly = true)
    public Page<StudentResponse> getAll(String search, Long departmentId, Integer semester, Pageable pageable) {
        if (search != null && !search.isEmpty()) {
            return studentRepository.findBySearch(search, pageable).map(this::toResponse);
        }
        if (departmentId != null || semester != null) {
            return studentRepository.findByFilters(departmentId, semester, pageable).map(this::toResponse);
        }
        return studentRepository.findAll(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public StudentResponse getById(Long id) {
        return studentRepository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Student", id));
    }

    @Transactional(readOnly = true)
    public StudentResponse getByUserId(Long userId) {
        return studentRepository.findByUserId(userId)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found for user: " + userId));
    }

    @Transactional
    public StudentResponse update(Long id, StudentRequest request) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student", id));

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", request.getDepartmentId()));

        User user = student.getUser();
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setPhone(request.getPhone());
        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        userRepository.save(user);

        student.setDepartment(department);
        student.setSemester(request.getSemester());
        student.setSection(request.getSection());
        student.setAdmissionYear(request.getAdmissionYear());
        student.setGuardianName(request.getGuardianName());
        student.setGuardianPhone(request.getGuardianPhone());
        studentRepository.save(student);

        return toResponse(student);
    }

    @Transactional
    public void delete(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student", id));
        studentRepository.delete(student);
    }

    public StudentResponse toResponse(Student student) {
        return StudentResponse.builder()
                .id(student.getId())
                .userId(student.getUser().getId())
                .firstName(student.getUser().getFirstName())
                .lastName(student.getUser().getLastName())
                .email(student.getUser().getEmail())
                .phone(student.getUser().getPhone())
                .rollNumber(student.getRollNumber())
                .departmentId(student.getDepartment() != null ? student.getDepartment().getId() : null)
                .departmentName(student.getDepartment() != null ? student.getDepartment().getDepartmentName() : null)
                .semester(student.getSemester())
                .section(student.getSection())
                .admissionYear(student.getAdmissionYear())
                .guardianName(student.getGuardianName())
                .guardianPhone(student.getGuardianPhone())
                .createdAt(student.getCreatedAt())
                .build();
    }
    @Transactional(readOnly = true)
    public List<StudentResponse> getByCourseId(Long courseId) {
        return studentCourseRepository.findByCourseId(courseId).stream()
                .map(sc -> toResponse(sc.getStudent()))
                .collect(Collectors.toList());
    }
}
