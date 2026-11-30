package ru.academy.dto;

import ru.academy.entity.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class Views {
    private Views() { }

    public record UserView(Long id, String name, String email, Role role) { }
    public record NamedView(Long id, String name) { }
    public record LessonView(Long id, String title, String content, String videoUrl, int orderIndex) { }
    public record ModuleView(Long id, String title, String description, int orderIndex, List<LessonView> lessons) { }
    public record CourseView(Long id, String title, String description, Long teacherId, String teacherName,
                             Long categoryId, String categoryName, int duration, LocalDate startDate,
                             List<String> tags, List<Long> tagIds, int moduleCount, int lessonCount,
                             int studentCount, List<ModuleView> modules) { }
    public record EnrollmentView(Long id, Long courseId, Long studentId, String studentName, String courseTitle,
                                 LocalDate enrollDate, String status) { }
    public record AssignmentView(Long id, Long lessonId, String title, String description, LocalDate dueDate,
                                 int maxScore, String lessonTitle, Long courseId, String courseTitle) { }
    public record SubmissionView(Long id, Long studentId, Long assignmentId, String content, String studentName,
                                 String assignmentTitle, Instant submittedAt, int maxScore, Integer score,
                                 String feedback, String status) { }
    public record OptionView(Long id, String text) { }
    public record QuestionView(Long id, String text, Question.Type type, List<OptionView> options) { }
    public record QuizView(Long id, Long moduleId, String title, String courseTitle,
                           int timeLimit, List<QuestionView> questions) { }
    public record ResultView(Long id, Long quizId, String quizTitle, Long studentId, String studentName,
                             int score, int total, double percentage, Instant takenAt) { }
    public record ScheduleView(Long id, Long lessonId, Instant startsAt, Instant endsAt, String location,
                               String lessonTitle, String courseTitle, String teacherName) { }
    public record Dashboard(long courses, long students, long lessons, long assignments, long pendingSubmissions,
                            long quizAttempts, double averageQuizScore, List<SubmissionView> recentSubmissions) { }
    public record ReviewView(Long id, Long studentId, Long courseId, int rating, String comment, Instant createdAt) { }
    public record ProgressView(Long id, Long studentId, Long lessonId, Instant completedAt) { }
    public record ProfileView(Long id, Long userId, String bio, String avatarUrl) { }

    public static UserView user(User u) { return new UserView(u.getId(), u.getName(), u.getEmail(), u.getRole()); }
    public static LessonView lesson(Lesson l) {
        return new LessonView(l.getId(), l.getTitle(), l.getContent(), l.getVideoUrl(), l.getOrderIndex());
    }
    public static ModuleView module(CourseModule m) {
        return new ModuleView(m.getId(), m.getTitle(), m.getDescription(), m.getOrderIndex(),
            m.getLessons().stream().map(Views::lesson).toList());
    }
    public static CourseView course(Course c) {
        var modules = c.getModules().stream().map(Views::module).toList();
        return new CourseView(c.getId(), c.getTitle(), c.getDescription(), c.getTeacher().getId(),
            c.getTeacher().getName(), c.getCategory().getId(), c.getCategory().getName(), c.getDuration(),
            c.getStartDate(), c.getTags().stream().map(Tag::getName).toList(),
            c.getTags().stream().map(Tag::getId).toList(), modules.size(),
            modules.stream().mapToInt(m -> m.lessons().size()).sum(), c.getEnrollments().size(), modules);
    }
    public static EnrollmentView enrollment(Enrollment e) {
        return new EnrollmentView(e.getId(), e.getCourse().getId(), e.getStudent().getId(),
            e.getStudent().getName(), e.getCourse().getTitle(), e.getEnrollDate(), e.getStatus());
    }
    public static AssignmentView assignment(Assignment a) {
        var c = a.getLesson().getModule().getCourse();
        return new AssignmentView(a.getId(), a.getLesson().getId(), a.getTitle(), a.getDescription(),
            a.getDueDate(), a.getMaxScore(), a.getLesson().getTitle(), c.getId(), c.getTitle());
    }
    public static SubmissionView submission(Submission s) {
        return new SubmissionView(s.getId(), s.getStudent().getId(), s.getAssignment().getId(), s.getContent(),
            s.getStudent().getName(), s.getAssignment().getTitle(), s.getSubmittedAt(),
            s.getAssignment().getMaxScore(), s.getScore(), s.getFeedback(), s.getScore() == null ? "SUBMITTED" : "GRADED");
    }
    public static QuizView quiz(Quiz q) {
        return new QuizView(q.getId(), q.getModule().getId(), q.getTitle(), q.getModule().getCourse().getTitle(),
            q.getTimeLimit(), q.getQuestions().stream().map(question -> new QuestionView(question.getId(),
                question.getText(), question.getType(), question.getOptions().stream()
                    .map(o -> new OptionView(o.getId(), o.getText())).toList())).toList());
    }
    public static ResultView result(QuizSubmission r) {
        return new ResultView(r.getId(), r.getQuiz().getId(), r.getQuiz().getTitle(), r.getStudent().getId(),
            r.getStudent().getName(), r.getScore(), r.getTotal(), percentage(r), r.getTakenAt());
    }
    public static double percentage(QuizSubmission r) {
        return r.getTotal() == 0 ? 0 : Math.round(r.getScore() * 1000.0 / r.getTotal()) / 10.0;
    }
    public static ScheduleView schedule(LessonSchedule s) {
        var course = s.getLesson().getModule().getCourse();
        return new ScheduleView(s.getId(), s.getLesson().getId(), s.getStartsAt(), s.getEndsAt(), s.getLocation(),
            s.getLesson().getTitle(), course.getTitle(), course.getTeacher().getName());
    }
}
