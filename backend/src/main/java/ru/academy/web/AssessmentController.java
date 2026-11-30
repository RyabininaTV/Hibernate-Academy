package ru.academy.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import ru.academy.dto.Inputs.*;
import ru.academy.dto.Views.*;
import ru.academy.service.AssignmentService;
import ru.academy.service.QuizService;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Validated
public class AssessmentController {
    private final AssignmentService assignments;
    private final QuizService quizzes;

    @GetMapping("/assignments")
    public List<AssignmentView> assignments() { return assignments.list(); }
    @GetMapping("/assignments/{id}")
    public AssignmentView assignment(@PathVariable @Positive Long id) { return assignments.get(id); }
    @PostMapping("/assignments")
    @ResponseStatus(HttpStatus.CREATED)
    public AssignmentView create(@RequestBody @Valid AssignmentInput i) { return assignments.save(null, i); }
    @PutMapping("/assignments/{id}")
    public AssignmentView update(@PathVariable @Positive Long id, @RequestBody @Valid AssignmentInput i) {
        return assignments.save(id, i);
    }
    @DeleteMapping("/assignments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable @Positive Long id) { assignments.delete(id); }
    @GetMapping("/submissions")
    public List<SubmissionView> submissions(@RequestParam(required = false) @Positive Long assignmentId,
                                           @RequestParam(required = false) @Positive Long studentId) {
        return assignments.submissions(assignmentId, studentId);
    }
    @PostMapping("/submissions")
    @ResponseStatus(HttpStatus.CREATED)
    public SubmissionView submit(@RequestBody @Valid SubmissionInput i) { return assignments.submit(i); }
    @PutMapping("/submissions/{id}/grade")
    public SubmissionView grade(@PathVariable @Positive Long id, @RequestBody @Valid GradeInput i) {
        return assignments.grade(id, i);
    }
    @GetMapping("/quizzes")
    public List<QuizView> quizzes() { return quizzes.list(); }
    @GetMapping("/quizzes/{id}")
    public QuizView quiz(@PathVariable @Positive Long id) { return quizzes.get(id); }
    @PostMapping("/quizzes")
    @ResponseStatus(HttpStatus.CREATED)
    public QuizView createQuiz(@RequestBody @Valid QuizInput i) { return quizzes.create(i); }
    @DeleteMapping("/quizzes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteQuiz(@PathVariable @Positive Long id) { quizzes.delete(id); }
    @PostMapping("/quizzes/{id}/take")
    @ResponseStatus(HttpStatus.CREATED)
    public ResultView take(@PathVariable @Positive Long id, @RequestBody @Valid QuizAttemptInput i) {
        return quizzes.take(id, i);
    }
    @GetMapping("/quiz-results")
    public List<ResultView> results(@RequestParam(required = false) @Positive Long studentId,
                                   @RequestParam(required = false) @Positive Long quizId) {
        return quizzes.results(studentId, quizId);
    }
}
