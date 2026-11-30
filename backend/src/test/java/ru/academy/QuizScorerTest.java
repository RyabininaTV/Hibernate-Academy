package ru.academy;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import ru.academy.dto.Inputs.SelectedAnswer;
import ru.academy.entity.*;
import ru.academy.exception.BusinessException;
import ru.academy.service.QuizScorer;

import static org.assertj.core.api.Assertions.*;

class QuizScorerTest {
    private final QuizScorer scorer = new QuizScorer();

    private Quiz quiz(Question.Type type) {
        var quiz = new Quiz();
        var q = new Question();
        ReflectionTestUtils.setField(q, "id", 1L);
        q.setType(type);
        quiz.getQuestions().add(q);
        for (long id = 10; id < 13; id++) {
            var option = new AnswerOption();
            ReflectionTestUtils.setField(option, "id", id);
            option.setCorrect(id == 10 || (type == Question.Type.MULTIPLE_CHOICE && id == 11));
            q.getOptions().add(option);
        }
        return quiz;
    }
    @Test
    void awardsPointForCorrectSingleChoice() {
        assertThat(scorer.score(quiz(Question.Type.SINGLE_CHOICE),
            List.of(new SelectedAnswer(1L, List.of(10L))))).isEqualTo(1);
    }
    @Test
    void givesZeroForWrongAnswer() {
        assertThat(scorer.score(quiz(Question.Type.SINGLE_CHOICE),
            List.of(new SelectedAnswer(1L, List.of(11L))))).isZero();
    }
    @Test
    void unansweredQuestionsGiveZero() {
        assertThat(scorer.score(quiz(Question.Type.SINGLE_CHOICE), List.of())).isZero();
    }
    @Test
    void multipleChoiceRequiresExactSet() {
        var q = quiz(Question.Type.MULTIPLE_CHOICE);
        assertThat(scorer.score(q, List.of(new SelectedAnswer(1L, List.of(10L, 11L))))).isEqualTo(1);
        assertThat(scorer.score(q, List.of(new SelectedAnswer(1L, List.of(10L))))).isZero();
        assertThat(scorer.score(q, List.of(new SelectedAnswer(1L, List.of(10L, 11L, 12L))))).isZero();
    }
    @Test
    void rejectsForeignOption() {
        assertThatThrownBy(() -> scorer.score(quiz(Question.Type.SINGLE_CHOICE),
            List.of(new SelectedAnswer(1L, List.of(99L))))).isInstanceOf(BusinessException.class);
    }
    @Test
    void rejectsMultipleOptionsForSingleChoice() {
        assertThatThrownBy(() -> scorer.score(quiz(Question.Type.SINGLE_CHOICE),
            List.of(new SelectedAnswer(1L, List.of(10L, 11L))))).isInstanceOf(BusinessException.class);
    }
    @Test
    void rejectsDuplicateQuestions() {
        var a = new SelectedAnswer(1L, List.of(10L));
        assertThatThrownBy(() -> scorer.score(quiz(Question.Type.SINGLE_CHOICE), List.of(a, a)))
            .isInstanceOf(BusinessException.class);
    }
    @Test
    void rejectsDuplicateOptionIds() {
        assertThatThrownBy(() -> scorer.score(quiz(Question.Type.MULTIPLE_CHOICE),
            List.of(new SelectedAnswer(1L, List.of(10L, 10L))))).isInstanceOf(BusinessException.class);
    }
}
