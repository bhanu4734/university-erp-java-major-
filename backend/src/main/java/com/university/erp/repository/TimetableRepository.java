package com.university.erp.repository;

import com.university.erp.entity.Timetable;
import com.university.erp.entity.enums.Day;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TimetableRepository extends JpaRepository<Timetable, Long> {

    List<Timetable> findByDay(Day day);

    List<Timetable> findByFacultyId(Long facultyId);

    List<Timetable> findByFacultyIdAndDay(Long facultyId, Day day);

    List<Timetable> findBySemesterAndSection(Integer semester, String section);

    List<Timetable> findBySemesterAndSectionAndDay(Integer semester, String section, Day day);

    @Query("SELECT t FROM Timetable t WHERE t.course.department.id = :departmentId " +
           "AND t.semester = :semester ORDER BY t.day, t.startTime")
    List<Timetable> findByDepartmentAndSemester(@Param("departmentId") Long departmentId,
                                                 @Param("semester") Integer semester);

    boolean existsByCourseIdAndFacultyIdAndDayAndStartTime(
            Long courseId, Long facultyId, Day day, java.time.LocalTime startTime);
}
