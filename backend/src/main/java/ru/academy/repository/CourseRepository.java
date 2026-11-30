package ru.academy.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import ru.academy.entity.Course;

public interface CourseRepository extends JpaRepository<Course, Long> {
    @Query("select distinct c from Course c left join fetch c.modules where c.id = :id")
    Optional<Course> findWithModulesById(Long id);
}
