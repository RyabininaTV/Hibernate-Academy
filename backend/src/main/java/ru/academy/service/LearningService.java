package ru.academy.service;

import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import ru.academy.dto.Inputs.*;
import ru.academy.dto.Views;
import ru.academy.dto.Views.*;
import ru.academy.entity.*;
import ru.academy.exception.BusinessException;
import ru.academy.repository.*;

@Service
@Validated
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class LearningService {
    private final References refs;
    private final LessonScheduleRepository schedule;
    private final CourseReviewRepository reviews;
    private final LessonProgressRepository progress;
    private final CourseRepository courses;
    private final UserRepository users;
    private final LessonRepository lessons;
    private final AssignmentRepository assignments;
    private final SubmissionRepository submissions;
    private final QuizSubmissionRepository results;

    public Dashboard dashboard() {
        var quizResults = results.findAll();
        return new Dashboard(courses.count(), users.countByRole(Role.STUDENT), lessons.count(), assignments.count(),
            submissions.countByScoreIsNull(), quizResults.size(),
            quizResults.stream().mapToDouble(Views::percentage).average().orElse(0),
            submissions.findTop5ByOrderBySubmittedAtDesc().stream().map(Views::submission).toList());
    }
    public List<ScheduleView> schedule() {
        return schedule.findAllByOrderByStartsAtAsc().stream().map(Views::schedule).toList();
    }
    @Transactional
    public ScheduleView saveSchedule(Long id, @Valid ScheduleInput i) {
        if (!i.endsAt().isAfter(i.startsAt())) {
            throw BusinessException.invalid("Время окончания должно быть позже начала");
        }
        var lesson = refs.lesson(i.lessonId());
        var teacherId = lesson.getModule().getCourse().getTeacher().getId();
        boolean conflict = schedule.findAll().stream().filter(s -> !s.getId().equals(id))
            .anyMatch(s -> s.getLesson().getModule().getCourse().getTeacher().getId().equals(teacherId)
                && s.getStartsAt().isBefore(i.endsAt()) && s.getEndsAt().isAfter(i.startsAt()));
        if (conflict) { throw BusinessException.conflict("У преподавателя уже есть занятие в это время"); }
        var s = id == null ? new LessonSchedule()
            : schedule.findById(id).orElseThrow(() -> BusinessException.missing("Занятие"));
        s.setLesson(lesson);
        s.setStartsAt(i.startsAt());
        s.setEndsAt(i.endsAt());
        s.setLocation(i.location());
        return Views.schedule(schedule.saveAndFlush(s));
    }
    @Transactional
    public void deleteSchedule(Long id) {
        schedule.delete(schedule.findById(id).orElseThrow(() -> BusinessException.missing("Занятие")));
    }
    public List<ReviewView> reviews() {
        return reviews.findAll().stream().map(r -> new ReviewView(r.getId(), r.getStudent().getId(),
            r.getCourse().getId(), r.getRating(), r.getComment(), r.getCreatedAt())).toList();
    }
    @Transactional
    public ReviewView review(@Valid ReviewInput i) {
        refs.requireEnrollment(i.studentId(), i.courseId());
        if (reviews.existsByStudentIdAndCourseId(i.studentId(), i.courseId())) {
            throw BusinessException.conflict("Отзыв о курсе уже оставлен");
        }
        var r = new CourseReview();
        r.setCourse(refs.course(i.courseId()));
        r.setStudent(refs.student(i.studentId()));
        r.setRating(i.rating());
        r.setComment(i.comment());
        reviews.saveAndFlush(r);
        return new ReviewView(r.getId(), i.studentId(), i.courseId(), r.getRating(), r.getComment(), r.getCreatedAt());
    }
    public List<ProgressView> progress(Long studentId) {
        return progress.findAll().stream().filter(p -> studentId == null || p.getStudent().getId().equals(studentId))
            .map(p -> new ProgressView(p.getId(), p.getStudent().getId(), p.getLesson().getId(), p.getCompletedAt())).toList();
    }
    @Transactional
    public ProgressView completeLesson(Long lessonId, Long studentId) {
        var l = refs.lesson(lessonId);
        refs.requireEnrollment(studentId, l.getModule().getCourse().getId());
        var p = progress.findByStudentIdAndLessonId(studentId, lessonId).orElseGet(() -> {
            var created = new LessonProgress();
            created.setLesson(l);
            created.setStudent(refs.student(studentId));
            return progress.saveAndFlush(created);
        });
        return new ProgressView(p.getId(), studentId, lessonId, p.getCompletedAt());
    }
}
