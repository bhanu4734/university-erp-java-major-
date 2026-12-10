package com.university.erp.security;

import com.university.erp.entity.Faculty;
import com.university.erp.entity.Student;
import com.university.erp.entity.User;
import com.university.erp.entity.enums.Role;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.FacultyRepository;
import com.university.erp.repository.StudentCourseRepository;
import com.university.erp.repository.StudentRepository;
import com.university.erp.repository.TimetableRepository;
import com.university.erp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Resolves the authenticated user from the security context and provides the
 * ownership checks used by controllers and services (a student may only see their
 * own records, a faculty member may only act on courses they teach).
 */
@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final TimetableRepository timetableRepository;
    private final StudentCourseRepository studentCourseRepository;

    @Transactional(readOnly = true)
    public User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) {
            throw new AccessDeniedException("Not authenticated");
        }
        return userRepository.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Current user not found"));
    }

    public Long getCurrentUserId() {
        return getCurrentUser().getId();
    }

    @Transactional(readOnly = true)
    public Student getCurrentStudent() {
        User user = getCurrentUser();
        return studentRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("No student profile exists for this account"));
    }

    @Transactional(readOnly = true)
    public Faculty getCurrentFaculty() {
        User user = getCurrentUser();
        return facultyRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("No faculty profile exists for this account"));
    }

    /** Throws 403 if the current user is a STUDENT whose student id is not {@code studentId}. */
    @Transactional(readOnly = true)
    public void assertStudentAccess(Long studentId) {
        User user = getCurrentUser();
        if (user.getRole() != Role.STUDENT) return;
        Student own = studentRepository.findByUserId(user.getId())
                .orElseThrow(() -> new AccessDeniedException("No student profile for current user"));
        if (!own.getId().equals(studentId)) {
            throw new AccessDeniedException("You can only access your own records");
        }
    }

    /** Non-admins may only look up their own user id. */
    @Transactional(readOnly = true)
    public void assertSelfOrAdmin(Long userId) {
        User user = getCurrentUser();
        if (user.getRole() != Role.ADMIN && !user.getId().equals(userId)) {
            throw new AccessDeniedException("You can only access your own profile");
        }
    }

    /** A faculty member teaches a course if they have a timetable slot for it or students registered under them. */
    @Transactional(readOnly = true)
    public boolean facultyTeachesCourse(Long facultyId, Long courseId) {
        return timetableRepository.existsByFacultyIdAndCourseId(facultyId, courseId)
                || studentCourseRepository.existsByFacultyIdAndCourseId(facultyId, courseId);
    }

    /** Admins pass; faculty must teach the course; anyone else is refused. */
    @Transactional(readOnly = true)
    public void assertCanManageCourse(Long courseId) {
        User user = getCurrentUser();
        if (user.getRole() == Role.ADMIN) return;
        if (user.getRole() != Role.FACULTY) {
            throw new AccessDeniedException("Access denied");
        }
        Faculty faculty = facultyRepository.findByUserId(user.getId())
                .orElseThrow(() -> new AccessDeniedException("No faculty profile for current user"));
        if (!facultyTeachesCourse(faculty.getId(), courseId)) {
            throw new AccessDeniedException("You do not teach this course");
        }
    }

    public boolean isAdmin() {
        return getCurrentUser().getRole() == Role.ADMIN;
    }
}
