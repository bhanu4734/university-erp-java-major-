package com.university.erp.service.impl;

import com.university.erp.dto.response.DashboardResponse;
import com.university.erp.dto.response.NotificationResponse;
import com.university.erp.entity.enums.Role;
import com.university.erp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final DepartmentRepository departmentRepository;
    private final FeeRepository feeRepository;
    private final LibraryBookRepository libraryBookRepository;
    private final BookIssueRepository bookIssueRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;

    @Transactional(readOnly = true)
    public DashboardResponse getAdminDashboard() {
        long totalStudents = userRepository.countByRole(Role.STUDENT);
        long totalFaculty = userRepository.countByRole(Role.FACULTY);
        long totalCourses = courseRepository.count();
        long totalDepartments = departmentRepository.count();

        Double totalCollected = feeRepository.getTotalCollected();
        Double totalPending = feeRepository.getTotalPending();

        long totalBooks = libraryBookRepository.count();
        long booksIssued = bookIssueRepository.countAllActive();

        List<NotificationResponse> recentNotifications = notificationRepository
                .findByActiveTrue(PageRequest.of(0, 5, Sort.by("createdAt").descending()))
                .stream().map(notificationService::toResponse).toList();

        // Students by department
        Map<String, Long> studentsByDept = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(
                        d -> d.getDepartmentName(),
                        d -> studentRepository.countByDepartment(d)
                ));

        return DashboardResponse.builder()
                .totalStudents(totalStudents)
                .totalFaculty(totalFaculty)
                .totalCourses(totalCourses)
                .totalDepartments(totalDepartments)
                .totalFeeCollected(totalCollected != null ? totalCollected : 0)
                .totalFeePending(totalPending != null ? totalPending : 0)
                .totalBooks(totalBooks)
                .booksIssued(booksIssued)
                .recentNotifications(recentNotifications)
                .studentsByDepartment(studentsByDept)
                .build();
    }
}
