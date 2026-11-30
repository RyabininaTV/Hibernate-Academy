package ru.academy.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.Lesson;

public interface LessonRepository extends JpaRepository<Lesson, Long> { }
