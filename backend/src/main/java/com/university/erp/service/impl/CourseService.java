package com.university.erp.service.impl;

import com.university.erp.dto.request.CourseRequest;
import com.university.erp.dto.response.CourseResponse;
import com.university.erp.entity.Course;
import com.university.erp.entity.Department;
import com.university.erp.exception.DuplicateResourceException;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.CourseRepository;
import com.university.erp.repository.DepartmentRepository;
import com.university.erp.repository.StudentCourseRepository;
import lombok.RequiredArgsConstructor;
import com.university.erp.repository.TimetableRepository;
import com.university.erp.repository.FacultyRepository;
import com.university.erp.entity.Faculty;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CourseService {

    private final CourseRepository courseRepository;
    private final DepartmentRepository departmentRepository;
    private final TimetableRepository timetableRepository;
    private final FacultyRepository facultyRepository;
    private final StudentCourseRepository studentCourseRepository;

    @Transactional
    public CourseResponse create(CourseRequest request) {
        String code = request.getCourseCode().trim();
        if (courseRepository.existsByCourseCode(code)) {
            throw new DuplicateResourceException("Course code already exists: " + code);
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", request.getDepartmentId()));

        Course course = Course.builder()
                .courseCode(code)
                .courseName(request.getCourseName().trim())
                .credits(request.getCredits())
                .semester(request.getSemester())
                .department(department)
                .description(request.getDescription())
                .active(true)
                .build();

        courseRepository.save(course);
        return toResponse(course);
    }

    @Transactional(readOnly = true)
    public Page<CourseResponse> getAll(String search, Long departmentId, Integer semester, Pageable pageable) {
        if (search != null && !search.isBlank()) {
            return courseRepository.findBySearch(search.trim(), pageable).map(this::toResponse);
        }
        if (departmentId != null || semester != null) {
            return courseRepository.findByFilters(departmentId, semester, pageable).map(this::toResponse);
        }
        return courseRepository.findAll(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> getBySemester(Integer semester) {
        // Only active courses: deactivated ones were still offered for registration
        return courseRepository.findBySemesterAndActiveTrue(semester).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public CourseResponse getById(Long id) {
        return courseRepository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Course", id));
    }

    @Transactional
    public CourseResponse update(Long id, CourseRequest request) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course", id));

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", request.getDepartmentId()));

        String code = request.getCourseCode().trim();
        if (!code.equals(course.getCourseCode()) && courseRepository.existsByCourseCode(code)) {
            throw new DuplicateResourceException("Course code already exists: " + code);
        }
        course.setCourseCode(code);
        course.setCourseName(request.getCourseName().trim());
        course.setCredits(request.getCredits());
        course.setSemester(request.getSemester());
        course.setDepartment(department);
        course.setDescription(request.getDescription());
        if (request.getActive() != null) course.setActive(request.getActive());
        courseRepository.save(course);

        return toResponse(course);
    }

    @Transactional
    public void delete(Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course", id));
        course.setActive(false);
        courseRepository.save(course);
    }

    public CourseResponse toResponse(Course course) {
        long enrolled = studentCourseRepository.countByCourseId(course.getId());
        return CourseResponse.builder()
                .id(course.getId())
                .courseCode(course.getCourseCode())
                .courseName(course.getCourseName())
                .credits(course.getCredits())
                .semester(course.getSemester())
                .departmentId(course.getDepartment() != null ? course.getDepartment().getId() : null)
                .departmentName(course.getDepartment() != null ? course.getDepartment().getDepartmentName() : null)
                .description(course.getDescription())
                .active(course.isActive())
                .createdAt(course.getCreatedAt())
                .enrolledCount((int) enrolled)
                .build();
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> getCoursesByFacultyUserId(Long userId) {
        Faculty faculty = facultyRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));
        // Courses a faculty member teaches: timetable slots plus courses students registered
        // for under them (previously only timetable slots counted, so attendance/marks pages
        // showed nothing for faculty without a scheduled slot).
        Map<Long, Course> courses = new LinkedHashMap<>();
        timetableRepository.findByFacultyId(faculty.getId())
                .forEach(t -> courses.putIfAbsent(t.getCourse().getId(), t.getCourse()));
        studentCourseRepository.findByFacultyId(faculty.getId())
                .forEach(sc -> courses.putIfAbsent(sc.getCourse().getId(), sc.getCourse()));
        return courses.values().stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }
}
