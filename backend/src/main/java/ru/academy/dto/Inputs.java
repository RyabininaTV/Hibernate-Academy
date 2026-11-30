package ru.academy.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import ru.academy.entity.Role;
import ru.academy.entity.Question;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class Inputs {
    private Inputs() { }

    public record UserInput(@NotBlank @Size(max = 120) String name,
                            @NotBlank @Email @Size(max = 254) String email, @NotNull Role role) { }
    public record NamedInput(@NotBlank @Size(max = 80) String name) { }
    public record CourseInput(@NotBlank @Size(max = 200) String title,
                              @NotNull @Size(max = 10000) String description,
                              @NotNull @Positive Long teacherId, @NotNull @Positive Long categoryId,
                              @Min(1) int duration, @NotNull LocalDate startDate,
                              List<@NotNull @Positive Long> tagIds) { }
    public record ModuleInput(@NotBlank @Size(max = 255) String title,
                              @NotNull @Size(max = 5000) String description, @Min(1) int orderIndex) { }
    public record LessonInput(@NotBlank @Size(max = 255) String title,
                              @NotNull @Size(max = 20000) String content,
                              @Size(max = 255) String videoUrl, @Min(1) int orderIndex) { }
    public record EnrollmentInput(@NotNull @Positive Long courseId, @NotNull @Positive Long studentId) { }
    public record AssignmentInput(@NotNull @Positive Long lessonId, @NotBlank @Size(max = 255) String title,
                                  @NotBlank @Size(max = 10000) String description,
                                  @NotNull LocalDate dueDate, @Min(1) int maxScore) { }
    public record SubmissionInput(@NotNull @Positive Long studentId, @NotNull @Positive Long assignmentId,
                                  @NotBlank @Size(max = 20000) String content) { }
    public record GradeInput(@NotNull @Positive Long teacherId, @NotNull @Min(0) Integer score,
                             @NotNull @Size(max = 5000) String feedback) { }
    public record QuizInput(@NotNull @Positive Long moduleId, @NotBlank @Size(max = 255) String title,
                            @Min(1) int timeLimit,
                            @NotNull @Size(min = 1, max = 100) List<@NotNull @Valid QuestionInput> questions) { }
    public record QuestionInput(@NotBlank @Size(max = 3000) String text, @NotNull Question.Type type,
                                @NotNull @Size(min = 2, max = 20) List<@NotNull @Valid OptionInput> options) { }
    public record OptionInput(@NotBlank @Size(max = 3000) String text, @NotNull Boolean correct) { }
    public record SelectedAnswer(@NotNull @Positive Long questionId,
                                 @NotNull List<@NotNull @Positive Long> optionIds) { }
    public record QuizAttemptInput(@NotNull @Positive Long studentId,
                                   @NotNull List<@NotNull @Valid SelectedAnswer> answers) { }
    public record ScheduleInput(@NotNull @Positive Long lessonId, @NotNull Instant startsAt,
                                @NotNull Instant endsAt, @NotBlank @Size(max = 255) String location) { }
    public record ReviewInput(@NotNull @Positive Long studentId, @NotNull @Positive Long courseId,
                              @Min(1) @Max(5) int rating, @NotBlank @Size(max = 5000) String comment) { }
    public record ProfileInput(@Size(max = 3000) String bio, @Size(max = 255) String avatarUrl) { }
}
