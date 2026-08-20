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

    @Transactional
    public MarksResponse create(MarksRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student", request.getStudentId()));
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));

        Marks marks = marksRepository.findByStudentIdAndCourseId(student.getId(), course.getId())
                .orElse(Marks.builder().student(student).course(course).build());

        marks.setInternalMarks(request.getInternalMarks());
        marks.setExternalMarks(request.getExternalMarks());
        marks.setSemester(request.getSemester());
        marks.setExamType(request.getExamType());

        double total = (request.getInternalMarks() != null ? request.getInternalMarks() : 0)
                + (request.getExternalMarks() != null ? request.getExternalMarks() : 0);
        marks.setTotalMarks(total);
        marks.setGrade(calculateGrade(total));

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

        marks.setInternalMarks(request.getInternalMarks());
        marks.setExternalMarks(request.getExternalMarks());
        double total = (request.getInternalMarks() != null ? request.getInternalMarks() : 0)
                + (request.getExternalMarks() != null ? request.getExternalMarks() : 0);
        marks.setTotalMarks(total);
        marks.setGrade(calculateGrade(total));
        marksRepository.save(marks);
        return toResponse(marks);
    }

    @Transactional
    public void delete(Long id) {
        if (!marksRepository.existsById(id))
            throw new ResourceNotFoundException("Marks", id);
        marksRepository.deleteById(id);
    }

    private String calculateGrade(double total) {
        if (total >= 90) return "O";
        if (total >= 80) return "A+";
        if (total >= 70) return "A";
        if (total >= 60) return "B+";
        if (total >= 50) return "B";
        if (total >= 40) return "C";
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
                .internalMarks(m.getInternalMarks())
                .externalMarks(m.getExternalMarks())
                .totalMarks(m.getTotalMarks())
                .grade(m.getGrade())
                .semester(m.getSemester())
                .examType(m.getExamType())
                .build();
    }
}
