package ru.academy.service;

import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import ru.academy.dto.Inputs.EnrollmentInput;
import ru.academy.dto.Views;
import ru.academy.dto.Views.EnrollmentView;
import ru.academy.entity.Enrollment;
import ru.academy.exception.BusinessException;
import ru.academy.repository.EnrollmentRepository;

@Service
@Validated
@Transactional(readOnly = true)
@RequiredArgsConstructor
@Slf4j
public class EnrollmentService {
    private final EnrollmentRepository enrollments;
    private final References refs;

    public List<EnrollmentView> list(Long courseId, Long studentId) {
        var source = courseId != null ? enrollments.findByCourseId(courseId)
            : studentId != null ? enrollments.findByStudentId(studentId) : enrollments.findAll();
        return source.stream().filter(e -> studentId == null || e.getStudent().getId().equals(studentId))
            .map(Views::enrollment).toList();
    }
    @Transactional
    public EnrollmentView enroll(@Valid EnrollmentInput input) {
        var course = refs.course(input.courseId());
        var student = refs.student(input.studentId());
        if (enrollments.existsByCourseIdAndStudentId(course.getId(), student.getId())) {
            throw BusinessException.conflict("Студент уже записан на этот курс");
        }
        var e = new Enrollment();
        e.setCourse(course);
        e.setStudent(student);
        enrollments.saveAndFlush(e);
        log.info("Создана запись на курс id={}", e.getId());
        return Views.enrollment(e);
    }
    @Transactional
    public void unenroll(Long id) {
        var e = enrollments.findById(id).orElseThrow(() -> BusinessException.missing("Запись на курс"));
        enrollments.delete(e);
        // Отписка не удаляет уже сданные работы и результаты тестов.
    }
}
