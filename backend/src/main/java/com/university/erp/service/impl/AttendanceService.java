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
import com.university.erp.entity.User;
import com.university.erp.entity.enums.Role;
import com.university.erp.security.CurrentUserService;
import java.util.HashSet;
import java.util.Set;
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
    private final CurrentUserService currentUserService;

    @Transactional
    public List<AttendanceResponse> markAttendance(AttendanceRequest request) {
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));
        if (request.getAttendanceDate().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Attendance cannot be marked for a future date");
        }

        // Faculty may only mark attendance for courses they teach. Admins have no faculty
        // profile (this used to fail with "Faculty not found"); their records carry no faculty.
        currentUserService.assertCanManageCourse(course.getId());
        User current = currentUserService.getCurrentUser();
        Faculty faculty = current.getRole() == Role.FACULTY ? currentUserService.getCurrentFaculty() : null;

        List<AttendanceResponse> responses = new ArrayList<>();
        Set<Long> seen = new HashSet<>();

        for (AttendanceRequest.AttendanceRecord record : request.getRecords()) {
            if (!seen.add(record.getStudentId())) {
                throw new IllegalArgumentException("Student " + record.getStudentId() + " appears more than once");
            }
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
                if (faculty != null) attendance.setFaculty(faculty);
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
        // Late counts as attended; excused classes are left out of the total
        long excused = attendanceRepository.countByStudentIdAndCourseIdAndStatus(
                studentId, courseId, AttendanceStatus.EXCUSED);
        long total = attendanceRepository.countByStudentIdAndCourseId(studentId, courseId) - excused;
        if (total <= 0) return 0.0;
        long attended = attendanceRepository.countByStudentIdAndCourseIdAndStatus(studentId, courseId, AttendanceStatus.PRESENT)
                + attendanceRepository.countByStudentIdAndCourseIdAndStatus(studentId, courseId, AttendanceStatus.LATE);
        return Math.round((double) attended / total * 1000) / 10.0;
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> getByCourseAndDate(Long courseId, LocalDate date) {
        currentUserService.assertCanManageCourse(courseId);
        return attendanceRepository.findByCourseIdAndAttendanceDate(courseId, date)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> getByFacultyAndDate(LocalDate date) {
        Faculty faculty = currentUserService.getCurrentFaculty();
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
                .courseCode(a.getCourse().getCourseCode())
                .facultyName(a.getFaculty() != null
                        ? a.getFaculty().getUser().getFirstName() + " " + a.getFaculty().getUser().getLastName() : null)
                .attendanceDate(a.getAttendanceDate())
                .status(a.getStatus())
                .remarks(a.getRemarks())
                .createdAt(a.getCreatedAt())
                .build();
    }
}
