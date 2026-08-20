package com.university.erp.service.impl;

import com.university.erp.dto.request.AttendanceRequest;
import com.university.erp.dto.response.AttendanceResponse;
import com.university.erp.entity.Attendance;
import com.university.erp.entity.Course;
import com.university.erp.entity.Faculty;
import com.university.erp.entity.Student;
import com.university.erp.entity.enums.AttendanceStatus;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.AttendanceRepository;
import com.university.erp.repository.CourseRepository;
import com.university.erp.repository.FacultyRepository;
import com.university.erp.repository.StudentRepository;
import com.university.erp.repository.StudentCourseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final FacultyRepository facultyRepository;
    private final StudentCourseRepository studentCourseRepository;

    @Transactional
    public List<AttendanceResponse> markAttendance(AttendanceRequest request, Long facultyUserId) {
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));

        Faculty faculty = facultyRepository.findByUserId(facultyUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));

        List<AttendanceResponse> responses = new ArrayList<>();

        for (AttendanceRequest.AttendanceRecord record : request.getRecords()) {
            Student student = studentRepository.findById(record.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Student", record.getStudentId()));

            if (!studentCourseRepository.existsByStudentIdAndCourseId(student.getId(), course.getId())) {
                throw new IllegalArgumentException("Cannot mark attendance: student is not registered for this course.");
            }

            Optional<Attendance> existing = attendanceRepository
                    .findByStudentIdAndCourseIdAndAttendanceDate(
                            student.getId(), course.getId(), request.getAttendanceDate());

            Attendance attendance;
            if (existing.isPresent()) {
                attendance = existing.get();
                attendance.setStatus(record.getStatus());
                attendance.setRemarks(record.getRemarks());
            } else {
                attendance = Attendance.builder()
                        .student(student)
                        .faculty(faculty)
                        .course(course)
                        .attendanceDate(request.getAttendanceDate())
                        .status(record.getStatus())
                        .remarks(record.getRemarks())
                        .build();
            }

            attendanceRepository.save(attendance);
            responses.add(toResponse(attendance));
        }

        return responses;
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> getByStudentAndCourse(Long studentId, Long courseId) {
        return attendanceRepository.findByStudentIdAndCourseId(studentId, courseId)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> getByStudent(Long studentId) {
        return attendanceRepository.findByStudentId(studentId)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public double getAttendancePercentage(Long studentId, Long courseId) {
        long total = attendanceRepository.countByStudentIdAndCourseId(studentId, courseId);
        if (total == 0) return 0.0;
        long present = attendanceRepository.countByStudentIdAndCourseIdAndStatus(
                studentId, courseId, AttendanceStatus.PRESENT);
        return (double) present / total * 100;
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> getByFacultyAndDate(Long facultyUserId, LocalDate date) {
        Faculty faculty = facultyRepository.findByUserId(facultyUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));
        return attendanceRepository.findByFacultyIdAndDate(faculty.getId(), date)
                .stream().map(this::toResponse).toList();
    }

    private AttendanceResponse toResponse(Attendance a) {
        return AttendanceResponse.builder()
                .id(a.getId())
                .studentId(a.getStudent().getId())
                .studentName(a.getStudent().getUser().getFirstName() + " " + a.getStudent().getUser().getLastName())
                .rollNumber(a.getStudent().getRollNumber())
                .courseId(a.getCourse().getId())
                .courseName(a.getCourse().getCourseName())
                .attendanceDate(a.getAttendanceDate())
                .status(a.getStatus())
                .remarks(a.getRemarks())
                .createdAt(a.getCreatedAt())
                .build();
    }
}
