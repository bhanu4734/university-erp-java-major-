package com.university.erp.service.impl;

import com.university.erp.dto.request.MarksRequest;
import com.university.erp.dto.response.MarksResponse;
import com.university.erp.entity.Course;
import com.university.erp.entity.Marks;
import com.university.erp.entity.Student;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.CourseRepository;
import com.university.erp.repository.MarksRepository;
import com.university.erp.repository.StudentRepository;
import com.university.erp.repository.StudentCourseRepository;
import com.university.erp.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MarksService {

    private final MarksRepository marksRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final StudentCourseRepository studentCourseRepository;
    private final CurrentUserService currentUserService;

    @Transactional
    public MarksResponse create(MarksRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student", request.getStudentId()));
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));
        currentUserService.assertCanManageCourse(course.getId());
        if (!studentCourseRepository.existsByStudentIdAndCourseId(student.getId(), course.getId())) {
            throw new IllegalArgumentException("Student " + student.getRollNumber()
                    + " is not registered for " + course.getCourseCode());
        }
        requireSomeMarks(request);

        Marks marks = marksRepository.findByStudentIdAndCourseId(student.getId(), course.getId())
                .orElse(Marks.builder().student(student).course(course).build());

        applyMarks(marks, request);
        if (marks.getSemester() == null) {
            marks.setSemester(course.getSemester());
        }

        marksRepository.save(marks);
        return toResponse(marks);
    }

    @Transactional(readOnly = true)
    public List<MarksResponse> getByStudent(Long studentId) {
        return marksRepository.findByStudentIdOrderBySemester(studentId)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public Page<MarksResponse> getByCourse(Long courseId, Pageable pageable) {
        currentUserService.assertCanManageCourse(courseId);
        return marksRepository.findByCourseId(courseId, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<MarksResponse> getByStudentAndSemester(Long studentId, Integer semester) {
        return marksRepository.findByStudentIdAndSemester(studentId, semester)
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public MarksResponse update(Long id, MarksRequest request) {
        Marks marks = marksRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Marks", id));
        currentUserService.assertCanManageCourse(marks.getCourse().getId());
        if (!marks.getStudent().getId().equals(request.getStudentId())
                || !marks.getCourse().getId().equals(request.getCourseId())) {
            throw new IllegalArgumentException("Student and course of a marks record cannot be changed");
        }
        requireSomeMarks(request);

        // Semester and exam type were ignored on update before
        applyMarks(marks, request);
        marksRepository.save(marks);
        return toResponse(marks);
    }

    @Transactional
    public void delete(Long id) {
        if (!marksRepository.existsById(id))
            throw new ResourceNotFoundException("Marks", id);
        marksRepository.deleteById(id);
    }

    private static void requireSomeMarks(MarksRequest request) {
        if (request.getInternalMarks() == null && request.getExternalMarks() == null) {
            throw new IllegalArgumentException("Enter internal or external marks");
        }
    }

    private void applyMarks(Marks marks, MarksRequest request) {
        marks.setInternalMarks(request.getInternalMarks());
        marks.setExternalMarks(request.getExternalMarks());
        if (request.getSemester() != null) marks.setSemester(request.getSemester());
        if (request.getExamType() != null) marks.setExamType(request.getExamType());

        double total = (request.getInternalMarks() != null ? request.getInternalMarks() : 0)
                + (request.getExternalMarks() != null ? request.getExternalMarks() : 0);
        marks.setTotalMarks(total);
        marks.setGrade(calculateGrade(total));
    }

    /** Internal is out of 50 and external out of 100, so grade on the percentage of 150. */
    static final double MAX_TOTAL = 150.0;

    private String calculateGrade(double total) {
        double pct = total / MAX_TOTAL * 100;
        if (pct >= 90) return "O";
        if (pct >= 80) return "A+";
        if (pct >= 70) return "A";
        if (pct >= 60) return "B+";
        if (pct >= 50) return "B";
        if (pct >= 40) return "C";
        return "F";
    }

    private MarksResponse toResponse(Marks m) {
        return MarksResponse.builder()
                .id(m.getId())
                .studentId(m.getStudent().getId())
                .studentName(m.getStudent().getUser().getFirstName() + " " + m.getStudent().getUser().getLastName())
                .rollNumber(m.getStudent().getRollNumber())
                .courseId(m.getCourse().getId())
                .courseCode(m.getCourse().getCourseCode())
                .courseName(m.getCourse().getCourseName())
                .courseCredits(m.getCourse().getCredits())
                .internalMarks(m.getInternalMarks())
                .externalMarks(m.getExternalMarks())
                .totalMarks(m.getTotalMarks())
                .grade(m.getGrade())
                .semester(m.getSemester())
                .examType(m.getExamType())
                .build();
    }
}
