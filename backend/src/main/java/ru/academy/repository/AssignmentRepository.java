package ru.academy.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.Assignment;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> { }
