package com.university.erp.service.impl;

import com.university.erp.dto.request.SubmissionRequest;
import com.university.erp.dto.response.SubmissionResponse;
import com.university.erp.entity.Assignment;
import com.university.erp.entity.Student;
import com.university.erp.entity.Submission;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.AssignmentRepository;
import com.university.erp.repository.StudentCourseRepository;
import com.university.erp.repository.StudentRepository;
import com.university.erp.repository.SubmissionRepository;
import com.university.erp.entity.User;
import com.university.erp.entity.enums.Role;
import com.university.erp.security.CurrentUserService;
import org.springframework.security.access.AccessDeniedException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SubmissionService {

    private final SubmissionRepository submissionRepository;
    private final AssignmentRepository assignmentRepository;
    private final StudentRepository studentRepository;
    private final StudentCourseRepository studentCourseRepository;
    private final CurrentUserService currentUserService;

    @Transactional
    public SubmissionResponse submit(Long studentId, SubmissionRequest request) {
        Assignment assignment = assignmentRepository.findById(request.getAssignmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Assignment", request.getAssignmentId()));

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        if (!assignment.isActive()) {
            throw new IllegalArgumentException("This assignment is closed for submissions.");
        }
        if (!studentCourseRepository.existsByStudentIdAndCourseId(student.getId(), assignment.getCourse().getId())) {
            throw new IllegalArgumentException("You are not registered for the course of this assignment.");
        }
        if (java.time.LocalDate.now().isAfter(assignment.getDueDate())) {
            throw new IllegalArgumentException("Cannot submit assignment: the deadline has passed.");
        }

        Submission submission = submissionRepository.findByAssignmentIdAndStudentId(assignment.getId(), student.getId())
                .orElse(null);

        if (submission == null) {
            submission = Submission.builder()
                    .assignment(assignment)
                    .student(student)
                    .submittedDate(LocalDateTime.now())
                    .filePath(request.getFilePath())
                    .fileName(request.getFileName().trim())
                    .graded(false)
                    .build();
        } else {
            if (submission.isGraded()) {
                throw new IllegalArgumentException("This submission has already been graded and can no longer be changed.");
            }
            submission.setSubmittedDate(LocalDateTime.now());
            submission.setFilePath(request.getFilePath());
            submission.setFileName(request.getFileName().trim());
        }

        submissionRepository.save(submission);
        return toResponse(submission);
    }

    @Transactional(readOnly = true)
    public List<SubmissionResponse> getSubmissionsByStudent(Long studentId) {
        return submissionRepository.findByStudentId(studentId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SubmissionResponse getSubmission(Long assignmentId, Long studentId) {
        Submission s = submissionRepository.findByAssignmentIdAndStudentId(assignmentId, studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found"));
        return toResponse(s);
    }

    @Transactional(readOnly = true)
    public List<SubmissionResponse> getSubmissionsByAssignment(Long assignmentId) {
        Assignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment", assignmentId));
        assertOwnsAssignment(assignment);
        return submissionRepository.findByAssignmentId(assignmentId, org.springframework.data.domain.Pageable.unpaged()).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public SubmissionResponse gradeSubmission(Long id, Double marks, String feedback) {
        Submission s = submissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Submission", id));
        assertOwnsAssignment(s.getAssignment());
        if (marks == null || marks < 0) {
            throw new IllegalArgumentException("Marks cannot be negative");
        }
        Integer max = s.getAssignment().getMaxMarks();
        if (max != null && marks > max) {
            throw new IllegalArgumentException("Marks cannot exceed the maximum of " + max);
        }
        s.setMarks(marks);
        s.setFeedback(feedback != null && !feedback.isBlank() ? feedback.trim() : null);
        s.setGraded(true);
        submissionRepository.save(s);
        return toResponse(s);
    }

    /** Faculty may only review submissions of their own assignments; admins may review any. */
    private void assertOwnsAssignment(Assignment assignment) {
        User current = currentUserService.getCurrentUser();
        if (current.getRole() == Role.ADMIN) return;
        if (current.getRole() != Role.FACULTY
                || !assignment.getFaculty().getUser().getId().equals(current.getId())) {
            throw new AccessDeniedException("You can only review submissions for your own assignments");
        }
    }

    private SubmissionResponse toResponse(Submission s) {
        return SubmissionResponse.builder()
                .id(s.getId())
                .assignmentId(s.getAssignment().getId())
                .assignmentTitle(s.getAssignment().getTitle())
                .studentId(s.getStudent().getId())
                .studentName(s.getStudent().getUser().getFirstName() + " " + s.getStudent().getUser().getLastName())
                .submittedDate(s.getSubmittedDate())
                .filePath(s.getFilePath())
                .fileName(s.getFileName())
                .marks(s.getMarks())
                .feedback(s.getFeedback())
                .graded(s.isGraded())
                .build();
    }
}
