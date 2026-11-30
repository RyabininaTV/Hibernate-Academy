package ru.academy.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import ru.academy.entity.*;
import ru.academy.exception.BusinessException;
import ru.academy.repository.*;

@Component
@RequiredArgsConstructor
public class References {
    private final UserRepository users;
    private final CourseRepository courses;
    private final CategoryRepository categories;
    private final ModuleRepository modules;
    private final LessonRepository lessons;
    private final AssignmentRepository assignments;
    private final QuizRepository quizzes;
    private final EnrollmentRepository enrollments;

    public User user(Long id) {
        return users.findById(id).orElseThrow(() -> BusinessException.missing("Пользователь"));
    }
    public User student(Long id) {
        var user = user(id);
        if (user.getRole() != Role.STUDENT) {
            throw BusinessException.invalid("Требуется пользователь с ролью STUDENT");
        }
        return user;
    }
    public User teacher(Long id) {
        var user = user(id);
        if (user.getRole() != Role.TEACHER) {
            throw BusinessException.invalid("Требуется пользователь с ролью TEACHER");
        }
        return user;
    }
    public Course course(Long id) {
        return courses.findById(id).orElseThrow(() -> BusinessException.missing("Курс"));
    }
    public Category category(Long id) {
        return categories.findById(id).orElseThrow(() -> BusinessException.missing("Категория"));
    }
    public CourseModule module(Long id) {
        return modules.findById(id).orElseThrow(() -> BusinessException.missing("Модуль"));
    }
    public Lesson lesson(Long id) {
        return lessons.findById(id).orElseThrow(() -> BusinessException.missing("Урок"));
    }
    public Assignment assignment(Long id) {
        return assignments.findById(id).orElseThrow(() -> BusinessException.missing("Задание"));
    }
    public Quiz quiz(Long id) {
        return quizzes.findById(id).orElseThrow(() -> BusinessException.missing("Тест"));
    }
    public void requireEnrollment(Long studentId, Long courseId) {
        student(studentId);
        if (!enrollments.existsByCourseIdAndStudentId(courseId, studentId)) {
            throw BusinessException.invalid("Студент не записан на этот курс");
        }
    }
}
