package ru.academy.service;

import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import ru.academy.dto.Inputs.SelectedAnswer;
import ru.academy.entity.*;
import ru.academy.exception.BusinessException;

@Component
public class QuizScorer {
    public int score(Quiz quiz, List<SelectedAnswer> answers) {
        var selected = new HashMap<Long, Set<Long>>();
        var questionIds = quiz.getQuestions().stream().map(Question::getId).collect(Collectors.toSet());
        for (var answer : answers) {
            if (!questionIds.contains(answer.questionId()) || selected.containsKey(answer.questionId())) {
                throw BusinessException.invalid("Неизвестный или повторяющийся вопрос");
            }
            var ids = new HashSet<>(answer.optionIds());
            if (ids.size() != answer.optionIds().size()) {
                throw BusinessException.invalid("Варианты ответа не должны повторяться");
            }
            selected.put(answer.questionId(), ids);
        }
        int score = 0;
        for (var question : quiz.getQuestions()) {
            var options = selected.getOrDefault(question.getId(), Set.of());
            var valid = question.getOptions().stream().map(AnswerOption::getId).collect(Collectors.toSet());
            if (!valid.containsAll(options)) {
                throw BusinessException.invalid("Вариант ответа относится к другому вопросу");
            }
            if (question.getType() == Question.Type.SINGLE_CHOICE && options.size() > 1) {
                throw BusinessException.invalid("В этом вопросе допустим только один ответ");
            }
            var correct = question.getOptions().stream().filter(AnswerOption::isCorrect)
                .map(AnswerOption::getId).collect(Collectors.toSet());
            if (!options.isEmpty() && options.equals(correct)) { score++; }
        }
        return score;
    }
}
