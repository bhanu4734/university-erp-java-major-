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
    private final com.university.erp.repository.MarksRepository marksRepository;
    private final com.university.erp.repository.TimetableRepository timetableRepository;

    public static final int MAX_COURSES = 5;

    @Transactional
    public StudentCourseResponse register(Long studentId, StudentCourseRequest request) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        if (studentCourseRepository.countByStudentId(studentId) >= MAX_COURSES) {
            throw new IllegalArgumentException("Cannot register for more than " + MAX_COURSES + " courses");
        }

        if (studentCourseRepository.existsByStudentIdAndCourseId(studentId, request.getCourseId())) {
            throw new IllegalArgumentException("Already registered for this course");
        }

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));
        if (!course.isActive()) {
            throw new IllegalArgumentException("This course is no longer offered");
        }

        Faculty faculty = facultyRepository.findById(request.getFacultyId())
                .orElseThrow(() -> new ResourceNotFoundException("Faculty", request.getFacultyId()));
        // A student may only register under a faculty member who actually teaches the course
        if (!timetableRepository.existsByFacultyIdAndCourseId(faculty.getId(), course.getId())) {
            throw new IllegalArgumentException("The selected faculty member does not teach "
                    + course.getCourseCode() + ". Choose an instructor from the course timetable.");
        }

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
        StudentCourse sc = studentCourseRepository.findByStudentIdAndCourseId(studentId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Registration not found"));
        if (marksRepository.findByStudentIdAndCourseId(studentId, courseId).isPresent()) {
            throw new IllegalArgumentException("Marks have already been recorded for this course, so it can no longer be dropped");
        }
        studentCourseRepository.delete(sc);
    }

    private StudentCourseResponse toResponse(StudentCourse sc) {
        return StudentCourseResponse.builder()
                .id(sc.getId())
                .studentId(sc.getStudent().getId())
                .courseId(sc.getCourse().getId())
                .courseCode(sc.getCourse().getCourseCode())
                .courseName(sc.getCourse().getCourseName())
                .credits(sc.getCourse().getCredits())
                .semester(sc.getCourse().getSemester())
                .facultyId(sc.getFaculty().getId())
                .facultyName(sc.getFaculty().getUser().getFirstName() + " " + sc.getFaculty().getUser().getLastName())
                .build();
    }
}
