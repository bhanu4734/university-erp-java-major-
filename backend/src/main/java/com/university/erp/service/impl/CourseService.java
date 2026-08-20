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

import java.util.List;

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
        if (courseRepository.existsByCourseCode(request.getCourseCode())) {
            throw new DuplicateResourceException("Course code already exists: " + request.getCourseCode());
        }

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department", request.getDepartmentId()));

        Course course = Course.builder()
                .courseCode(request.getCourseCode())
                .courseName(request.getCourseName())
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
        if (search != null && !search.isEmpty()) {
            return courseRepository.findBySearch(search, pageable).map(this::toResponse);
        }
        if (departmentId != null || semester != null) {
            return courseRepository.findByFilters(departmentId, semester, pageable).map(this::toResponse);
        }
        return courseRepository.findAll(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> getBySemester(Integer semester) {
        return courseRepository.findBySemester(semester).stream().map(this::toResponse).toList();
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

        course.setCourseCode(request.getCourseCode());
        course.setCourseName(request.getCourseName());
        course.setCredits(request.getCredits());
        course.setSemester(request.getSemester());
        course.setDepartment(department);
        course.setDescription(request.getDescription());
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
        int enrolled = studentCourseRepository != null ? studentCourseRepository.findByCourseId(course.getId()).size() : 0;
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
                .enrolledCount(enrolled)
                .build();
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> getCoursesByFacultyUserId(Long userId) {
        Faculty faculty = facultyRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));
        return timetableRepository.findByFacultyId(faculty.getId()).stream()
                .map(t -> t.getCourse())
                .distinct()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }
}
