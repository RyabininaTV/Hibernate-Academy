package ru.academy.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.LessonProgress;

public interface LessonProgressRepository extends JpaRepository<LessonProgress, Long> {
    Optional<LessonProgress> findByStudentIdAndLessonId(Long studentId, Long lessonId);
}
