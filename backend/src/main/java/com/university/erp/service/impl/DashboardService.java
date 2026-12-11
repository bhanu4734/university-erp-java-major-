package com.university.erp.service.impl;

import com.university.erp.dto.response.DashboardResponse;
import com.university.erp.dto.response.NotificationResponse;
import com.university.erp.entity.enums.AttendanceStatus;
import com.university.erp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final CourseRepository courseRepository;
    private final DepartmentRepository departmentRepository;
    private final FeeRepository feeRepository;
    private final LibraryBookRepository libraryBookRepository;
    private final BookIssueRepository bookIssueRepository;
    private final NotificationRepository notificationRepository;
    private final AttendanceRepository attendanceRepository;
    private final NotificationService notificationService;
    private final PaymentService paymentService;

    private static final DateTimeFormatter DAY_LABEL = DateTimeFormatter.ofPattern("dd MMM");

    @Transactional(readOnly = true)
    public DashboardResponse getAdminDashboard() {
        Double totalCollected = feeRepository.getTotalCollected();
        Double totalPending = feeRepository.getTotalPending();

        List<NotificationResponse> recentNotifications = notificationRepository
                .findByActiveTrue(PageRequest.of(0, 5, Sort.by("createdAt").descending()))
                .stream().map(notificationService::toResponse).toList();

        // Students per active department (ordered by name)
        Map<String, Long> studentsByDept = new LinkedHashMap<>();
        departmentRepository.findByActiveTrueOrderByDepartmentNameAsc()
                .forEach(d -> studentsByDept.put(d.getDepartmentName(), studentRepository.countByDepartment(d)));

        // Late counts as attended; excused classes are left out
        long totalMarked = attendanceRepository.count() - attendanceRepository.countByStatus(AttendanceStatus.EXCUSED);
        long attended = attendanceRepository.countByStatus(AttendanceStatus.PRESENT)
                + attendanceRepository.countByStatus(AttendanceStatus.LATE);
        double overallAttendance = totalMarked <= 0 ? 0 : round1(attended * 100.0 / totalMarked);

        double collected = totalCollected != null ? totalCollected : 0;
        double pending = totalPending != null ? totalPending : 0;
        double collectionRate = collected + pending <= 0 ? 0 : round1(collected * 100.0 / (collected + pending));

        Map<String, Long> statusBreakdown = new LinkedHashMap<>();
        for (com.university.erp.entity.enums.PaymentStatus st : com.university.erp.entity.enums.PaymentStatus.values()) {
            statusBreakdown.put(st.name(), feeRepository.countByPaymentStatus(st));
        }

        List<Map<String, Object>> defaulters = feeRepository.findTopDefaulters(PageRequest.of(0, 6)).stream()
                .map(r -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("studentId", r[0]);
                    m.put("studentName", r[1]);
                    m.put("rollNumber", r[2]);
                    m.put("department", r[3]);
                    m.put("overdueAmount", ((Number) r[4]).doubleValue());
                    m.put("overdueFees", ((Number) r[5]).longValue());
                    return m;
                }).toList();

        return DashboardResponse.builder()
                .feeCollectionRate(collectionRate)
                .feeStatusBreakdown(statusBreakdown)
                .recentPayments(paymentService.getRecent(8))
                .paymentSummary(paymentService.getSummary())
                .topDefaulters(defaulters)
                .totalStudents(studentRepository.count())
                .totalFaculty(facultyRepository.count())
                .totalCourses(courseRepository.countByActiveTrue())
                .totalDepartments(studentsByDept.size())
                .overallAttendancePercentage(overallAttendance)
                .totalFeeCollected(totalCollected != null ? totalCollected : 0)
                .totalFeePending(totalPending != null ? totalPending : 0)
                .totalBooks(libraryBookRepository.count())
                .booksIssued(bookIssueRepository.countAllActive())
                .activeNotifications(notificationRepository.countByActiveTrue())
                .recentNotifications(recentNotifications)
                .studentsByDepartment(studentsByDept)
                .attendanceTrend(attendanceTrend())
                .feeCollectionTrend(feeCollectionTrend())
                .build();
    }

    /** Daily attendance % for the last 7 days (days without records are left out). */
    private Map<String, Double> attendanceTrend() {
        LocalDate end = LocalDate.now();
        LocalDate start = end.minusDays(6);
        Map<String, Double> trend = new LinkedHashMap<>();
        for (Object[] row : attendanceRepository.getOverallTrend(start, end)) {
            LocalDate date = (LocalDate) row[0];
            long present = ((Number) row[1]).longValue();
            long total = ((Number) row[2]).longValue();
            trend.put(date.format(DAY_LABEL), total == 0 ? 0 : round1(present * 100.0 / total));
        }
        return trend;
    }

    /** Fees collected per month for the last 6 months, including months with nothing collected. */
    private Map<String, Double> feeCollectionTrend() {
        YearMonth current = YearMonth.now();
        YearMonth first = current.minusMonths(5);
        Map<YearMonth, Double> byMonth = new LinkedHashMap<>();
        for (int i = 0; i < 6; i++) byMonth.put(first.plusMonths(i), 0.0);
        for (Object[] row : feeRepository.findPaymentsSince(first.atDay(1))) {
            YearMonth ym = YearMonth.from((LocalDate) row[0]);
            byMonth.computeIfPresent(ym, (k, v) -> v + ((Number) row[1]).doubleValue());
        }
        Map<String, Double> trend = new LinkedHashMap<>();
        byMonth.forEach((ym, v) -> trend.put(
                ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + ym.getYear(), v));
        return trend;
    }

    private static double round1(double v) {
        return Math.round(v * 10) / 10.0;
    }
}
