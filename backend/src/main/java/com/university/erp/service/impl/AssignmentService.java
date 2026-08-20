package com.university.erp.service.impl;

import com.university.erp.dto.request.AssignmentRequest;
import com.university.erp.dto.response.AssignmentResponse;
import com.university.erp.entity.Assignment;
import com.university.erp.entity.Course;
import com.university.erp.entity.Faculty;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.AssignmentRepository;
import com.university.erp.repository.CourseRepository;
import com.university.erp.repository.FacultyRepository;
import com.university.erp.repository.SubmissionRepository;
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

    @Transactional
    public AssignmentResponse create(AssignmentRequest request, Long facultyUserId) {
        Faculty faculty = facultyRepository.findByUserId(facultyUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));

        Assignment assignment = Assignment.builder()
                .title(request.getTitle())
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
    public Page<AssignmentResponse> getByFaculty(Long facultyUserId, Pageable pageable) {
        Faculty faculty = facultyRepository.findByUserId(facultyUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));
        return assignmentRepository.findByFacultyId(faculty.getId(), pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<AssignmentResponse> getByCourse(Long courseId, Pageable pageable) {
        return assignmentRepository.findByCourseId(courseId, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<AssignmentResponse> getUpcoming() {
        return assignmentRepository.findUpcomingAssignments(LocalDate.now())
                .stream().map(this::toResponse).toList();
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

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));

        assignment.setTitle(request.getTitle());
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
        assignment.setActive(false);
        assignmentRepository.save(assignment);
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
