package ru.academy.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.Tag;

public interface TagRepository extends JpaRepository<Tag, Long> { }
