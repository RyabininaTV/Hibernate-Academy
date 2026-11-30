package ru.academy.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import ru.academy.dto.Inputs.*;
import ru.academy.dto.Views.*;
import ru.academy.service.CatalogService;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Validated
public class CatalogController {
    private final CatalogService catalog;

    @GetMapping("/healthz")
    public Map<String, String> health() { return Map.of("status", "ok"); }
    @GetMapping("/courses")
    public List<CourseView> courses() { return catalog.courses(); }
    @GetMapping("/courses/{id}")
    public CourseView course(@PathVariable @Positive Long id) { return catalog.course(id); }
    @PostMapping("/courses")
    @ResponseStatus(HttpStatus.CREATED)
    public CourseView create(@RequestBody @Valid CourseInput input) { return catalog.createCourse(input); }
    @PutMapping("/courses/{id}")
    public CourseView update(@PathVariable @Positive Long id, @RequestBody @Valid CourseInput input) {
        return catalog.updateCourse(id, input);
    }
    @DeleteMapping("/courses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable @Positive Long id) { catalog.deleteCourse(id); }
    @PostMapping("/courses/{id}/modules")
    @ResponseStatus(HttpStatus.CREATED)
    public ModuleView module(@PathVariable @Positive Long id, @RequestBody @Valid ModuleInput input) {
        return catalog.createModule(id, input);
    }
    @PutMapping("/modules/{id}")
    public ModuleView updateModule(@PathVariable @Positive Long id, @RequestBody @Valid ModuleInput input) {
        return catalog.updateModule(id, input);
    }
    @DeleteMapping("/modules/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteModule(@PathVariable @Positive Long id) { catalog.deleteModule(id); }
    @PostMapping("/modules/{id}/lessons")
    @ResponseStatus(HttpStatus.CREATED)
    public LessonView lesson(@PathVariable @Positive Long id, @RequestBody @Valid LessonInput input) {
        return catalog.createLesson(id, input);
    }
    @PutMapping("/lessons/{id}")
    public LessonView updateLesson(@PathVariable @Positive Long id, @RequestBody @Valid LessonInput input) {
        return catalog.updateLesson(id, input);
    }
    @DeleteMapping("/lessons/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteLesson(@PathVariable @Positive Long id) { catalog.deleteLesson(id); }
    @GetMapping("/categories")
    public List<NamedView> categories() { return catalog.categories(); }
    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public NamedView category(@RequestBody @Valid NamedInput input) { return catalog.saveCategory(null, input); }
    @PutMapping("/categories/{id}")
    public NamedView category(@PathVariable @Positive Long id, @RequestBody @Valid NamedInput input) {
        return catalog.saveCategory(id, input);
    }
    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable @Positive Long id) { catalog.deleteCategory(id); }
    @GetMapping("/tags")
    public List<NamedView> tags() { return catalog.tags(); }
    @PostMapping("/tags")
    @ResponseStatus(HttpStatus.CREATED)
    public NamedView tag(@RequestBody @Valid NamedInput input) { return catalog.saveTag(null, input); }
    @PutMapping("/tags/{id}")
    public NamedView tag(@PathVariable @Positive Long id, @RequestBody @Valid NamedInput input) {
        return catalog.saveTag(id, input);
    }
    @DeleteMapping("/tags/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTag(@PathVariable @Positive Long id) { catalog.deleteTag(id); }
}
