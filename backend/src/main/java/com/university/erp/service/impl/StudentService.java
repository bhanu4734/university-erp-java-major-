package com.university.erp.service.impl;

import com.university.erp.dto.request.StudentRequest;
import com.university.erp.dto.response.StudentResponse;
import com.university.erp.entity.BookIssue;
import com.university.erp.entity.Department;
import com.university.erp.entity.LibraryBook;
import com.university.erp.repository.BookIssueRepository;
import com.university.erp.repository.LibraryBookRepository;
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

    private static final String DEFAULT_PASSWORD = "Student@123";
    private static final int MIN_PASSWORD_LENGTH = 8;

    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final StudentCourseRepository studentCourseRepository;
    private final BookIssueRepository bookIssueRepository;
    private final LibraryBookRepository libraryBookRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public StudentResponse create(StudentRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        String rollNumber = request.getRollNumber().trim();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Email already registered: " + email);
        }
        if (studentRepository.existsByRollNumber(rollNumber)) {
            throw new DuplicateResourceException("Roll number already exists: " + rollNumber);
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", request.getDepartmentId()));

        // Blank password (the form's default) -> default password, instead of encoding ""
        String password = isBlank(request.getPassword()) ? DEFAULT_PASSWORD : validatePassword(request.getPassword());

        User user = User.builder()
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .email(email)
                .password(passwordEncoder.encode(password))
                .phone(request.getPhone())
                .role(Role.STUDENT)
                .build();
        userRepository.save(user);

        Student student = Student.builder()
                .user(user)
                .rollNumber(rollNumber)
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
        if (search != null && !search.isBlank()) {
            return studentRepository.findBySearch(search.trim(), pageable).map(this::toResponse);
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

        // Email and roll number were silently ignored on update before.
        String email = request.getEmail().trim().toLowerCase();
        if (!email.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Email already registered: " + email);
        }
        String rollNumber = request.getRollNumber().trim();
        if (!rollNumber.equals(student.getRollNumber()) && studentRepository.existsByRollNumber(rollNumber)) {
            throw new DuplicateResourceException("Roll number already exists: " + rollNumber);
        }

        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        user.setEmail(email);
        user.setPhone(request.getPhone());
        if (!isBlank(request.getPassword())) {
            user.setPassword(passwordEncoder.encode(validatePassword(request.getPassword())));
        }
        userRepository.save(user);

        student.setRollNumber(rollNumber);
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
        // Return any books still on loan so the library's available-copy counts stay correct
        for (BookIssue issue : bookIssueRepository.findByStudentIdAndReturned(id, false)) {
            LibraryBook book = issue.getBook();
            int available = book.getAvailableCopies() != null ? book.getAvailableCopies() : 0;
            book.setAvailableCopies(available + 1);
            book.setAvailability(true);
            libraryBookRepository.save(book);
        }
        // Deleting only the student row left the login account behind: the "deleted" student
        // could still sign in and the email could never be reused. Deleting the user cascades
        // (JPA + ON DELETE CASCADE) to the student and all dependent records.
        userRepository.delete(student.getUser());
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

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private static String validatePassword(String password) {
        if (password.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalArgumentException("Password must be at least " + MIN_PASSWORD_LENGTH + " characters");
        }
        return password;
    }
}
