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
import ru.academy.service.EnrollmentService;
import ru.academy.service.UserService;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Validated
public class UserController {
    private final UserService users;
    private final EnrollmentService enrollments;

    @GetMapping("/users")
    public List<UserView> list() { return users.list(); }
    @GetMapping("/users/{id}")
    public UserView get(@PathVariable @Positive Long id) { return users.get(id); }
    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public UserView create(@RequestBody @Valid UserInput input) { return users.create(input); }
    @PutMapping("/users/{id}")
    public UserView update(@PathVariable @Positive Long id, @RequestBody @Valid UserInput input) {
        return users.update(id, input);
    }
    @DeleteMapping("/users/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable @Positive Long id) { users.delete(id); }
    @GetMapping("/users/{id}/profile")
    public ProfileView profile(@PathVariable @Positive Long id) { return users.profile(id); }
    @PutMapping("/users/{id}/profile")
    public ProfileView profile(@PathVariable @Positive Long id, @RequestBody @Valid ProfileInput input) {
        return users.saveProfile(id, input);
    }
    @GetMapping("/enrollments")
    public List<EnrollmentView> listEnrollments(@RequestParam(required = false) @Positive Long courseId,
                                               @RequestParam(required = false) @Positive Long studentId) {
        return enrollments.list(courseId, studentId);
    }
    @PostMapping("/enrollments")
    @ResponseStatus(HttpStatus.CREATED)
    public EnrollmentView enroll(@RequestBody @Valid EnrollmentInput input) { return enrollments.enroll(input); }
    @DeleteMapping("/enrollments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unenroll(@PathVariable @Positive Long id) { enrollments.unenroll(id); }
}
