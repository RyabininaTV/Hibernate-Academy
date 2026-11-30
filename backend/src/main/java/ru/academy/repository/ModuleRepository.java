package ru.academy.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.CourseModule;

public interface ModuleRepository extends JpaRepository<CourseModule, Long> { }
