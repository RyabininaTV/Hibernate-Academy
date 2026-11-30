package ru.academy.service;

import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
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
@Slf4j
public class QuizService {
    private final References refs;
    private final QuizRepository quizzes;
    private final QuizSubmissionRepository results;
    private final QuizScorer scorer;

    public List<QuizView> list() { return quizzes.findAll().stream().map(Views::quiz).toList(); }
    public QuizView get(Long id) { return Views.quiz(refs.quiz(id)); }
    @Transactional
    public QuizView create(@Valid QuizInput input) {
        var module = refs.module(input.moduleId());
        if (quizzes.existsByModuleId(module.getId())) {
            throw BusinessException.conflict("У модуля уже есть тест");
        }
        var quiz = new Quiz();
        quiz.setModule(module);
        quiz.setTitle(input.title());
        quiz.setTimeLimit(input.timeLimit());
        for (var item : input.questions()) {
            long correctCount = item.options().stream().filter(OptionInput::correct).count();
            if (correctCount == 0 || (item.type() == Question.Type.SINGLE_CHOICE && correctCount != 1)) {
                throw BusinessException.invalid("Укажите корректное количество верных вариантов ответа");
            }
            var question = new Question();
            question.setQuiz(quiz);
            question.setText(item.text());
            question.setType(item.type());
            for (var option : item.options()) {
                var o = new AnswerOption();
                o.setQuestion(question);
                o.setText(option.text());
                o.setCorrect(option.correct());
                question.getOptions().add(o);
            }
            quiz.getQuestions().add(question);
        }
        return Views.quiz(quizzes.saveAndFlush(quiz));
    }
    @Transactional
    public ResultView take(Long id, @Valid QuizAttemptInput input) {
        var q = refs.quiz(id);
        refs.requireEnrollment(input.studentId(), q.getModule().getCourse().getId());
        var result = new QuizSubmission();
        result.setQuiz(q);
        result.setStudent(refs.student(input.studentId()));
        result.setScore(scorer.score(q, input.answers()));
        result.setTotal(q.getQuestions().size());
        results.saveAndFlush(result);
        log.info("Сохранён результат теста id={}", result.getId());
        return Views.result(result);
    }
    public List<ResultView> results(Long studentId, Long quizId) {
        var source = studentId != null ? results.findByStudentId(studentId)
            : quizId != null ? results.findByQuizId(quizId) : results.findAll();
        return source.stream().filter(r -> quizId == null || r.getQuiz().getId().equals(quizId))
            .map(Views::result).toList();
    }
    @Transactional
    public void delete(Long id) {
        quizzes.delete(refs.quiz(id));
        quizzes.flush();
    }
}
