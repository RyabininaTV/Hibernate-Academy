package ru.academy.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.academy.entity.LessonSchedule;

public interface LessonScheduleRepository extends JpaRepository<LessonSchedule, Long> {
    List<LessonSchedule> findAllByOrderByStartsAtAsc();
}
