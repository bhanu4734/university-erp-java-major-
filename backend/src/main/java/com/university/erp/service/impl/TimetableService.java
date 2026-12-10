package com.university.erp.service.impl;

import com.university.erp.dto.request.TimetableRequest;
import com.university.erp.dto.response.TimetableResponse;
import com.university.erp.entity.Course;
import com.university.erp.entity.Faculty;
import com.university.erp.entity.Timetable;
import com.university.erp.entity.enums.Day;
import com.university.erp.exception.ResourceNotFoundException;
import com.university.erp.repository.CourseRepository;
import com.university.erp.repository.FacultyRepository;
import com.university.erp.repository.TimetableRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TimetableService {

    private final TimetableRepository timetableRepository;
    private final CourseRepository courseRepository;
    private final FacultyRepository facultyRepository;

    @Transactional
    public TimetableResponse create(TimetableRequest request) {
        validateSlot(request, null);
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));
        Faculty faculty = facultyRepository.findById(request.getFacultyId())
                .orElseThrow(() -> new ResourceNotFoundException("Faculty", request.getFacultyId()));

        Timetable timetable = Timetable.builder()
                .course(course)
                .faculty(faculty)
                .classroom(blankToNull(request.getClassroom()))
                .day(request.getDay())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .semester(request.getSemester())
                .section(blankToNull(request.getSection()))
                .build();

        timetableRepository.save(timetable);
        return toResponse(timetable);
    }

    /** All slots ordered Monday..Saturday, then by start time (there was no list endpoint). */
    @Transactional(readOnly = true)
    public List<TimetableResponse> getAll() {
        return timetableRepository.findAll().stream()
                .sorted(Comparator.comparing(Timetable::getDay).thenComparing(Timetable::getStartTime))
                .map(this::toResponse).toList();
    }

    private void validateSlot(TimetableRequest request, Long excludeId) {
        if (!request.getEndTime().isAfter(request.getStartTime())) {
            throw new IllegalArgumentException("End time must be after start time");
        }
        long clashes = timetableRepository.countFacultyOverlaps(request.getFacultyId(), request.getDay(),
                request.getStartTime(), request.getEndTime(), excludeId);
        if (clashes > 0) {
            throw new IllegalArgumentException("This faculty member already has a class that overlaps "
                    + request.getDay() + " " + request.getStartTime() + "-" + request.getEndTime());
        }
        if (request.getClassroom() != null && !request.getClassroom().isBlank()) {
            long roomClashes = timetableRepository.countClassroomOverlaps(request.getClassroom().trim(),
                    request.getDay(), request.getStartTime(), request.getEndTime(), excludeId);
            if (roomClashes > 0) {
                throw new IllegalArgumentException("Classroom " + request.getClassroom().trim()
                        + " is already booked at an overlapping time on " + request.getDay());
            }
        }
    }

    @Transactional(readOnly = true)
    public List<TimetableResponse> getByFaculty(Long facultyUserId) {
        Faculty faculty = facultyRepository.findByUserId(facultyUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));
        return timetableRepository.findByFacultyId(faculty.getId()).stream()
                .sorted(Comparator.comparing(Timetable::getDay).thenComparing(Timetable::getStartTime))
                .map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<TimetableResponse> getByFacultyAndDay(Long facultyUserId, Day day) {
        Faculty faculty = facultyRepository.findByUserId(facultyUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Faculty not found"));
        return timetableRepository.findByFacultyIdAndDay(faculty.getId(), day)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<TimetableResponse> getBySemesterAndSection(Integer semester, String section) {
        return timetableRepository.findBySemesterAndSection(semester, section)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<TimetableResponse> getByDay(Day day) {
        return timetableRepository.findByDay(day)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public TimetableResponse getById(Long id) {
        return timetableRepository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Timetable", id));
    }

    @Transactional
    public TimetableResponse update(Long id, TimetableRequest request) {
        Timetable tt = timetableRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Timetable", id));
        validateSlot(request, id);
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course", request.getCourseId()));
        Faculty faculty = facultyRepository.findById(request.getFacultyId())
                .orElseThrow(() -> new ResourceNotFoundException("Faculty", request.getFacultyId()));

        tt.setCourse(course);
        tt.setFaculty(faculty);
        tt.setClassroom(blankToNull(request.getClassroom()));
        tt.setDay(request.getDay());
        tt.setStartTime(request.getStartTime());
        tt.setEndTime(request.getEndTime());
        tt.setSemester(request.getSemester());
        tt.setSection(blankToNull(request.getSection()));
        timetableRepository.save(tt);
        return toResponse(tt);
    }

    @Transactional
    public void delete(Long id) {
        if (!timetableRepository.existsById(id))
            throw new ResourceNotFoundException("Timetable", id);
        timetableRepository.deleteById(id);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private TimetableResponse toResponse(Timetable t) {
        return TimetableResponse.builder()
                .id(t.getId())
                .courseId(t.getCourse().getId())
                .courseCode(t.getCourse().getCourseCode())
                .courseName(t.getCourse().getCourseName())
                .facultyId(t.getFaculty().getId())
                .facultyName(t.getFaculty().getUser().getFirstName() + " " + t.getFaculty().getUser().getLastName())
                .classroom(t.getClassroom())
                .day(t.getDay())
                .startTime(t.getStartTime())
                .endTime(t.getEndTime())
                .semester(t.getSemester())
                .section(t.getSection())
                .build();
    }
}
