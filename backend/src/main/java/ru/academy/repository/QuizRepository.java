package ru.academy.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.Quiz;

public interface QuizRepository extends JpaRepository<Quiz, Long> {
    boolean existsByModuleId(Long moduleId);
}
