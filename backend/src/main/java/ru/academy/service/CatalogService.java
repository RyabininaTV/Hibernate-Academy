package ru.academy.service;

import jakarta.validation.Valid;
import java.util.LinkedHashSet;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import ru.academy.dto.Inputs.*;
import ru.academy.dto.Views;
import ru.academy.dto.Views.*;
import ru.academy.entity.*;
import ru.academy.exception.BusinessException;
import ru.academy.repository.*;

@Service
@Validated
@Transactional(readOnly = true)
@RequiredArgsConstructor
@Slf4j
public class CatalogService {
    private final References refs;
    private final CourseRepository courses;
    private final ModuleRepository modules;
    private final LessonRepository lessons;
    private final CategoryRepository categories;
    private final TagRepository tags;
    private final EnrollmentRepository enrollments;

    public List<CourseView> courses() { return courses.findAll().stream().map(Views::course).toList(); }
    public CourseView course(Long id) {
        return Views.course(courses.findWithModulesById(id).orElseThrow(() -> BusinessException.missing("Курс")));
    }
    @Transactional
    public CourseView createCourse(@Valid CourseInput input) {
        var c = new Course();
        apply(c, input);
        courses.saveAndFlush(c);
        log.info("Создан курс id={}", c.getId());
        return Views.course(c);
    }
    @Transactional
    public CourseView updateCourse(Long id, @Valid CourseInput input) {
        var c = refs.course(id);
        apply(c, input);
        return Views.course(c);
    }
    private void apply(Course c, CourseInput i) {
        c.setTitle(i.title().trim());
        c.setDescription(i.description());
        c.setTeacher(refs.teacher(i.teacherId()));
        c.setCategory(refs.category(i.categoryId()));
        c.setDuration(i.duration());
        c.setStartDate(i.startDate());
        var selected = new LinkedHashSet<Tag>();
        if (i.tagIds() != null) {
            i.tagIds().forEach(id -> selected.add(tags.findById(id)
                .orElseThrow(() -> BusinessException.missing("Тег"))));
        }
        c.setTags(selected);
    }
    @Transactional
    public void deleteCourse(Long id) {
        var c = refs.course(id);
        if (enrollments.existsByCourseId(id)) {
            throw BusinessException.conflict("Нельзя удалить курс с записанными студентами");
        }
        // Результаты, отзывы и прогресс защищены внешними ключами без каскадного удаления.
        courses.delete(c);
        courses.flush();
        log.info("Удалён курс id={}", id);
    }
    @Transactional
    public ModuleView createModule(Long courseId, @Valid ModuleInput input) {
        var m = new CourseModule();
        m.setCourse(refs.course(courseId));
        apply(m, input);
        return Views.module(modules.saveAndFlush(m));
    }
    @Transactional
    public ModuleView updateModule(Long id, @Valid ModuleInput input) {
        var m = refs.module(id);
        apply(m, input);
        return Views.module(m);
    }
    private void apply(CourseModule m, ModuleInput i) {
        m.setTitle(i.title().trim());
        m.setDescription(i.description());
        m.setOrderIndex(i.orderIndex());
    }
    @Transactional
    public void deleteModule(Long id) {
        modules.delete(refs.module(id));
        modules.flush();
    }
    @Transactional
    public LessonView createLesson(Long moduleId, @Valid LessonInput input) {
        var lesson = new Lesson();
        lesson.setModule(refs.module(moduleId));
        apply(lesson, input);
        return Views.lesson(lessons.saveAndFlush(lesson));
    }
    @Transactional
    public LessonView updateLesson(Long id, @Valid LessonInput input) {
        var lesson = refs.lesson(id);
        apply(lesson, input);
        return Views.lesson(lesson);
    }
    private void apply(Lesson l, LessonInput i) {
        l.setTitle(i.title().trim());
        l.setContent(i.content());
        l.setVideoUrl(i.videoUrl() == null ? "" : i.videoUrl());
        l.setOrderIndex(i.orderIndex());
    }
    @Transactional
    public void deleteLesson(Long id) {
        lessons.delete(refs.lesson(id));
        lessons.flush();
    }
    public List<NamedView> categories() {
        return categories.findAll().stream().map(c -> new NamedView(c.getId(), c.getName())).toList();
    }
    @Transactional
    public NamedView saveCategory(Long id, @Valid NamedInput i) {
        var c = id == null ? new Category() : refs.category(id);
        c.setName(i.name().trim());
        categories.saveAndFlush(c);
        return new NamedView(c.getId(), c.getName());
    }
    @Transactional
    public void deleteCategory(Long id) {
        categories.delete(refs.category(id));
        categories.flush();
    }
    public List<NamedView> tags() {
        return tags.findAll().stream().map(t -> new NamedView(t.getId(), t.getName())).toList();
    }
    @Transactional
    public NamedView saveTag(Long id, @Valid NamedInput i) {
        var t = id == null ? new Tag() : tags.findById(id).orElseThrow(() -> BusinessException.missing("Тег"));
        t.setName(i.name().trim());
        tags.saveAndFlush(t);
        return new NamedView(t.getId(), t.getName());
    }
    @Transactional
    public void deleteTag(Long id) {
        tags.delete(tags.findById(id).orElseThrow(() -> BusinessException.missing("Тег")));
        tags.flush();
    }
}
