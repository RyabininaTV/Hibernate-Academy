package ru.academy.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.QuizSubmission;

public interface QuizSubmissionRepository extends JpaRepository<QuizSubmission, Long> {
    List<QuizSubmission> findByStudentId(Long studentId);
    List<QuizSubmission> findByQuizId(Long quizId);
}
