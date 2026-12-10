package com.university.erp.repository;

import com.university.erp.entity.Attendance;
import com.university.erp.entity.enums.AttendanceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    Optional<Attendance> findByStudentIdAndCourseIdAndAttendanceDate(
            Long studentId, Long courseId, LocalDate date);

    List<Attendance> findByStudentIdAndCourseId(Long studentId, Long courseId);

    List<Attendance> findByStudentId(Long studentId);

    Page<Attendance> findByCourseIdAndAttendanceDate(Long courseId, LocalDate date, Pageable pageable);

    List<Attendance> findByCourseIdAndAttendanceDate(Long courseId, LocalDate date);

    @Query("SELECT COUNT(a) FROM Attendance a WHERE a.student.id = :studentId " +
           "AND a.course.id = :courseId AND a.status = :status")
    long countByStudentIdAndCourseIdAndStatus(@Param("studentId") Long studentId,
                                              @Param("courseId") Long courseId,
                                              @Param("status") AttendanceStatus status);

    @Query("SELECT COUNT(a) FROM Attendance a WHERE a.student.id = :studentId AND a.course.id = :courseId")
    long countByStudentIdAndCourseId(@Param("studentId") Long studentId, @Param("courseId") Long courseId);

    @Query("SELECT a FROM Attendance a WHERE a.faculty.id = :facultyId AND a.attendanceDate = :date")
    List<Attendance> findByFacultyIdAndDate(@Param("facultyId") Long facultyId,
                                             @Param("date") LocalDate date);

    @Query("SELECT a.attendanceDate, " +
           "SUM(CASE WHEN a.status IN (com.university.erp.entity.enums.AttendanceStatus.PRESENT, " +
           "com.university.erp.entity.enums.AttendanceStatus.LATE) THEN 1 ELSE 0 END), " +
           "COUNT(a) FROM Attendance a " +
           "WHERE a.attendanceDate BETWEEN :startDate AND :endDate " +
           "AND a.status <> com.university.erp.entity.enums.AttendanceStatus.EXCUSED " +
           "GROUP BY a.attendanceDate ORDER BY a.attendanceDate")
    List<Object[]> getOverallTrend(@Param("startDate") LocalDate startDate,
                                   @Param("endDate") LocalDate endDate);

    long countByStatus(AttendanceStatus status);

    @Query("SELECT a.attendanceDate, " +
           "SUM(CASE WHEN a.status = 'PRESENT' THEN 1 ELSE 0 END), " +
           "COUNT(a) FROM Attendance a " +
           "WHERE a.course.id = :courseId " +
           "AND a.attendanceDate BETWEEN :startDate AND :endDate " +
           "GROUP BY a.attendanceDate ORDER BY a.attendanceDate")
    List<Object[]> getAttendanceTrendByCourse(@Param("courseId") Long courseId,
                                               @Param("startDate") LocalDate startDate,
                                               @Param("endDate") LocalDate endDate);
}
