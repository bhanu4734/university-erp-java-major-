package com.university.erp.service.impl;

import com.university.erp.dto.request.AssignmentRequest;
import com.university.erp.dto.response.AssignmentResponse;
import com.university.erp.entity.Assignment;
import com.university.erp.entity.Course;
import com.university.erp.entity.Faculty;
import com.university.erp.entity.User;
import com.university.erp.entity.enums.Role;
import com.university.erp.security.CurrentUserService;
import org.springframework.security.access.AccessDeniedException;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.AssignmentRepository;
import com.university.erp.repository.CourseRepository;
import com.university.erp.repository.FacultyRepository;
import com.university.erp.repository.SubmissionRepository;
import com.university.erp.repository.StudentCourseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AssignmentService {

    private final AssignmentRepository assignmentRepository;
    private final CourseRepository courseRepository;
    private final FacultyRepository facultyRepository;
    private final SubmissionRepository submissionRepository;
    private final CurrentUserService currentUserService;
    private final StudentCourseRepository studentCourseRepository;

    @Transactional
    public AssignmentResponse create(AssignmentRequest request) {
        Faculty faculty = currentUserService.getCurrentFaculty();
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));
        currentUserService.assertCanManageCourse(course.getId());
        if (request.getDueDate().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Due date cannot be in the past");
        }

        Assignment assignment = Assignment.builder()
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .dueDate(request.getDueDate())
                .faculty(faculty)
                .course(course)
                .maxMarks(request.getMaxMarks())
                .active(true)
                .build();

        assignmentRepository.save(assignment);
        return toResponse(assignment);
    }

    @Transactional(readOnly = true)
    public Page<AssignmentResponse> getAll(Pageable pageable) {
        return assignmentRepository.findAll(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<AssignmentResponse> getMyAsFaculty(Pageable pageable) {
        Faculty faculty = currentUserService.getCurrentFaculty();
        return assignmentRepository.findByFacultyId(faculty.getId(), pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<AssignmentResponse> getByCourse(Long courseId, Pageable pageable) {
        return assignmentRepository.findByCourseId(courseId, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<AssignmentResponse> getUpcoming() {
        // Students only see assignments of the courses they are registered for
        User current = currentUserService.getCurrentUser();
        if (current.getRole() == Role.STUDENT) {
            List<Long> courseIds = registeredCourseIds();
            if (courseIds.isEmpty()) return List.of();
            return assignmentRepository.findUpcomingByCourseIds(courseIds, LocalDate.now())
                    .stream().map(this::toResponse).toList();
        }
        if (current.getRole() == Role.FACULTY) {
            Faculty faculty = currentUserService.getCurrentFaculty();
            return assignmentRepository.findUpcomingByFaculty(faculty.getId(), LocalDate.now())
                    .stream().filter(Assignment::isActive).map(this::toResponse).toList();
        }
        return assignmentRepository.findUpcomingAssignments(LocalDate.now())
                .stream().map(this::toResponse).toList();
    }

    /** All active assignments of the current student's registered courses, soonest first. */
    @Transactional(readOnly = true)
    public List<AssignmentResponse> getMyAsStudent() {
        List<Long> courseIds = registeredCourseIds();
        if (courseIds.isEmpty()) return List.of();
        return assignmentRepository.findActiveByCourseIds(courseIds)
                .stream().map(this::toResponse).toList();
    }

    private List<Long> registeredCourseIds() {
        Long studentId = currentUserService.getCurrentStudent().getId();
        return studentCourseRepository.findByStudentId(studentId).stream()
                .map(sc -> sc.getCourse().getId()).toList();
    }

    @Transactional(readOnly = true)
    public AssignmentResponse getById(Long id) {
        return assignmentRepository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment", id));
    }

    @Transactional
    public AssignmentResponse update(Long id, AssignmentRequest request) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment", id));
        assertCanModify(assignment);

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));
        if (!course.getId().equals(assignment.getCourse().getId())) {
            currentUserService.assertCanManageCourse(course.getId());
        }

        assignment.setTitle(request.getTitle().trim());
        assignment.setDescription(request.getDescription());
        assignment.setDueDate(request.getDueDate());
        assignment.setCourse(course);
        assignment.setMaxMarks(request.getMaxMarks());
        assignmentRepository.save(assignment);
        return toResponse(assignment);
    }

    @Transactional
    public void delete(Long id) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment", id));
        assertCanModify(assignment);
        // Was a soft delete (active=false), but every list still returned the row, so
        // "deleted" assignments never disappeared. Submissions are removed by cascade.
        assignmentRepository.delete(assignment);
    }

    /** Faculty may only change their own assignments; admins may change any. */
    private void assertCanModify(Assignment assignment) {
        User current = currentUserService.getCurrentUser();
        if (current.getRole() == Role.FACULTY
                && !assignment.getFaculty().getUser().getId().equals(current.getId())) {
            throw new AccessDeniedException("You can only modify your own assignments");
        }
    }

    private AssignmentResponse toResponse(Assignment a) {
        return AssignmentResponse.builder()
                .id(a.getId())
                .title(a.getTitle())
                .description(a.getDescription())
                .dueDate(a.getDueDate())
                .facultyId(a.getFaculty().getId())
                .facultyName(a.getFaculty().getUser().getFirstName() + " " + a.getFaculty().getUser().getLastName())
                .courseId(a.getCourse().getId())
                .courseCode(a.getCourse().getCourseCode())
                .courseName(a.getCourse().getCourseName())
                .maxMarks(a.getMaxMarks())
                .active(a.isActive())
                .submissionCount(submissionRepository.countByAssignmentId(a.getId()))
                .createdAt(a.getCreatedAt())
                .build();
    }
}
