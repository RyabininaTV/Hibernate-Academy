package ru.academy.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.AnswerOption;

public interface AnswerOptionRepository extends JpaRepository<AnswerOption, Long> { }
