package com.university.erp.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardResponse {
    // Counts
    private long totalStudents;
    private long totalFaculty;
    private long totalCourses;
    private long totalDepartments;

    // Attendance
    private double overallAttendancePercentage;

    // Financial
    private double totalFeeCollected;
    private double totalFeePending;

    // Library
    private long totalBooks;
    private long booksIssued;

    // Notifications
    private long activeNotifications;

    // Charts
    private Map<String, Long> studentsByDepartment;
    private Map<String, Double> attendanceTrend;
    private Map<String, Double> feeCollectionTrend;

    // Recent
    private List<NotificationResponse> recentNotifications;

    // Finance
    /** Collected / (collected + outstanding), as a percentage. */
    private double feeCollectionRate;
    private Map<String, Long> feeStatusBreakdown;
    private List<PaymentResponse> recentPayments;
    private PaymentSummaryResponse paymentSummary;
    private List<Map<String, Object>> topDefaulters;
}
