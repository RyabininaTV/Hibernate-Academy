package ru.academy.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import ru.academy.dto.Inputs.*;
import ru.academy.dto.Views.*;
import ru.academy.service.LearningService;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Validated
public class LearningController {
    private final LearningService learning;

    @GetMapping("/dashboard")
    public Dashboard dashboard() { return learning.dashboard(); }
    @GetMapping("/schedule")
    public List<ScheduleView> schedule() { return learning.schedule(); }
    @PostMapping("/schedule")
    @ResponseStatus(HttpStatus.CREATED)
    public ScheduleView schedule(@RequestBody @Valid ScheduleInput input) {
        return learning.saveSchedule(null, input);
    }
    @PutMapping("/schedule/{id}")
    public ScheduleView schedule(@PathVariable @Positive Long id, @RequestBody @Valid ScheduleInput input) {
        return learning.saveSchedule(id, input);
    }
    @DeleteMapping("/schedule/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSchedule(@PathVariable @Positive Long id) { learning.deleteSchedule(id); }
    @GetMapping("/reviews")
    public List<ReviewView> reviews() { return learning.reviews(); }
    @PostMapping("/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewView review(@RequestBody @Valid ReviewInput input) { return learning.review(input); }
    @GetMapping("/progress")
    public List<ProgressView> progress(@RequestParam(required = false) @Positive Long studentId) {
        return learning.progress(studentId);
    }
    @PutMapping("/lessons/{id}/complete")
    public ProgressView complete(@PathVariable @Positive Long id, @RequestParam @Positive Long studentId) {
        return learning.completeLesson(id, studentId);
    }
}
