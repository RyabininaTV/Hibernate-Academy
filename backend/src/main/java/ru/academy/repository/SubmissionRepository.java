package ru.academy.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.Submission;

public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    boolean existsByStudentIdAndAssignmentId(Long studentId, Long assignmentId);
    List<Submission> findByStudentId(Long studentId);
    List<Submission> findByAssignmentId(Long assignmentId);
    List<Submission> findTop5ByOrderBySubmittedAtDesc();
    long countByScoreIsNull();
}
