package com.university.erp.service.impl;

import com.university.erp.dto.request.StudentCourseRequest;
import com.university.erp.dto.response.StudentCourseResponse;
import com.university.erp.entity.Course;
import com.university.erp.entity.Faculty;
import com.university.erp.entity.Student;
import com.university.erp.entity.StudentCourse;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.CourseRepository;
import com.university.erp.repository.FacultyRepository;
import com.university.erp.repository.StudentRepository;
import com.university.erp.repository.StudentCourseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StudentCourseService {

    private final StudentCourseRepository studentCourseRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final FacultyRepository facultyRepository;

    @Transactional
    public StudentCourseResponse register(Long studentId, StudentCourseRequest request) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        if (studentCourseRepository.countByStudentId(studentId) >= 5) {
            throw new IllegalArgumentException("Cannot register for more than 5 courses");
        }

        if (studentCourseRepository.existsByStudentIdAndCourseId(studentId, request.getCourseId())) {
            throw new IllegalArgumentException("Already registered for this course");
        }

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));

        Faculty faculty = facultyRepository.findById(request.getFacultyId())
                .orElseThrow(() -> new ResourceNotFoundException("Faculty", request.getFacultyId()));

        StudentCourse sc = StudentCourse.builder()
                .student(student)
                .course(course)
                .faculty(faculty)
                .build();

        studentCourseRepository.save(sc);
        return toResponse(sc);
    }

    @Transactional(readOnly = true)
    public List<StudentCourseResponse> getRegisteredCourses(Long studentId) {
        return studentCourseRepository.findByStudentId(studentId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deregister(Long studentId, Long courseId) {
        List<StudentCourse> list = studentCourseRepository.findByStudentId(studentId);
        for (StudentCourse sc : list) {
            if (sc.getCourse().getId().equals(courseId)) {
                studentCourseRepository.delete(sc);
                return;
            }
        }
        throw new ResourceNotFoundException("Registration not found");
    }

    private StudentCourseResponse toResponse(StudentCourse sc) {
        return StudentCourseResponse.builder()
                .id(sc.getId())
                .studentId(sc.getStudent().getId())
                .courseId(sc.getCourse().getId())
                .courseCode(sc.getCourse().getCourseCode())
                .courseName(sc.getCourse().getCourseName())
                .facultyId(sc.getFaculty().getId())
                .facultyName(sc.getFaculty().getUser().getFirstName() + " " + sc.getFaculty().getUser().getLastName())
                .build();
    }
}
