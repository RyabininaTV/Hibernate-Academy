package ru.academy;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import jakarta.validation.ConstraintViolationException;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import ru.academy.dto.Inputs.*;
import ru.academy.dto.Views.*;
import ru.academy.entity.*;
import ru.academy.exception.BusinessException;
import ru.academy.repository.*;
import ru.academy.service.*;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class PlatformIntegrationTest {
    @Autowired UserService users;
    @Autowired CatalogService catalog;
    @Autowired EnrollmentService enrollments;
    @Autowired AssignmentService assignments;
    @Autowired QuizService quizzes;
    @Autowired LearningService learning;
    @Autowired CourseRepository courseRepository;
    @Autowired ModuleRepository moduleRepository;
    @Autowired LessonRepository lessonRepository;
    @Autowired EnrollmentRepository enrollmentRepository;
    @Autowired SubmissionRepository submissionRepository;
    @Autowired QuizSubmissionRepository quizSubmissionRepository;
    @Autowired EntityManager em;
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    UserView teacher;
    UserView student;
    NamedView category;
    CourseView course;
    ModuleView module;
    LessonView lesson;

    @BeforeEach
    void fixture() {
        var suffix = UUID.randomUUID().toString();
        teacher = users.create(new UserInput("Преподаватель", "t-" + suffix + "@example.org", Role.TEACHER));
        student = users.create(new UserInput("Студент", "s-" + suffix + "@example.org", Role.STUDENT));
        category = catalog.saveCategory(null, new NamedInput("Java-" + suffix));
        course = catalog.createCourse(courseInput("Hibernate"));
        module = catalog.createModule(course.id(), new ModuleInput("Основы", "Описание", 1));
        lesson = catalog.createLesson(module.id(), new LessonInput("Сущности", "Материал", "", 1));
        em.flush();
        em.clear();
    }
    CourseInput courseInput(String title) {
        return new CourseInput(title, "Описание", teacher.id(), category.id(), 24, LocalDate.now(), List.of());
    }
    AssignmentView assignment() {
        return assignments.save(null, new AssignmentInput(lesson.id(), "Практика", "Реализуйте сущность", LocalDate.now().plusDays(7), 100));
    }
    void enroll() { enrollments.enroll(new EnrollmentInput(course.id(), student.id())); }
    QuizView quiz() {
        return quizzes.create(new QuizInput(module.id(), "Основы", 15, List.of(new QuestionInput(
            "JPA — это?", Question.Type.SINGLE_CHOICE, List.of(
                new OptionInput("Спецификация", true), new OptionInput("База данных", false))))));
    }

    @Test
    void createsSixteenJpaEntities() {
        assertThat(em.getMetamodel().getEntities()).hasSize(16);
        assertThat(courseRepository.existsById(course.id())).isTrue();
    }
    @Test
    void readsCourseStructureAsDetachedSafeDto() {
        var found = catalog.course(course.id());
        assertThat(found.modules()).hasSize(1);
        assertThat(found.modules().getFirst().lessons()).extracting(LessonView::title).containsExactly("Сущности");
        assertThat(found.teacherName()).isEqualTo("Преподаватель");
    }
    @Test
    void updatesCourseAndReadsFromDatabase() {
        catalog.updateCourse(course.id(), courseInput("Новый заголовок"));
        em.flush();
        em.clear();
        assertThat(catalog.course(course.id()).title()).isEqualTo("Новый заголовок");
    }
    @Test
    void deletesUnusedCourseAndCascadesModulesLessonsButKeepsTeacher() {
        catalog.deleteCourse(course.id());
        em.clear();
        assertThat(courseRepository.existsById(course.id())).isFalse();
        assertThat(moduleRepository.existsById(module.id())).isFalse();
        assertThat(lessonRepository.existsById(lesson.id())).isFalse();
        assertThat(users.get(teacher.id()).id()).isEqualTo(teacher.id());
    }
    @Test
    void cascadesPersistFromCourseToModulesAndLessons() {
        var c = new Course();
        c.setTitle("Каскад");
        c.setDescription("");
        c.setDuration(8);
        c.setStartDate(LocalDate.now());
        c.setTeacher(em.getReference(User.class, teacher.id()));
        c.setCategory(em.getReference(Category.class, category.id()));
        var m = new CourseModule();
        m.setTitle("Модуль");
        m.setOrderIndex(1);
        m.setCourse(c);
        c.getModules().add(m);
        var l = new Lesson();
        l.setTitle("Урок");
        l.setContent("Текст");
        l.setOrderIndex(1);
        l.setModule(m);
        m.getLessons().add(l);
        courseRepository.saveAndFlush(c);
        em.clear();
        assertThat(catalog.course(c.getId()).modules().getFirst().lessons()).hasSize(1);
    }
    @Test
    void preventsDeletingCourseWithEnrolledStudents() {
        enroll();
        assertThatThrownBy(() -> catalog.deleteCourse(course.id())).isInstanceOf(BusinessException.class);
        assertThat(courseRepository.existsById(course.id())).isTrue();
    }
    @Test
    void enrollsListsAndUnenrollsStudent() {
        var entry = enrollments.enroll(new EnrollmentInput(course.id(), student.id()));
        assertThat(enrollments.list(course.id(), null)).hasSize(1);
        assertThat(enrollments.list(null, student.id())).hasSize(1);
        enrollments.unenroll(entry.id());
        em.flush();
        assertThat(enrollmentRepository.existsById(entry.id())).isFalse();
    }
    @Test
    void preventsDuplicateEnrollment() {
        enroll();
        assertThatThrownBy(this::enroll).isInstanceOf(BusinessException.class).hasMessageContaining("уже записан");
    }
    @Test
    void rejectsTeacherEnrollingAsStudent() {
        assertThatThrownBy(() -> enrollments.enroll(new EnrollmentInput(course.id(), teacher.id())))
            .isInstanceOf(BusinessException.class).hasMessageContaining("STUDENT");
    }
    @Test
    void rejectsStudentAsCourseTeacher() {
        var i = new CourseInput("Курс", "", student.id(), category.id(), 1, LocalDate.now(), List.of());
        assertThatThrownBy(() -> catalog.createCourse(i)).isInstanceOf(BusinessException.class);
    }
    @Test
    void rejectsMissingStudent() {
        assertThatThrownBy(() -> enrollments.enroll(new EnrollmentInput(course.id(), Long.MAX_VALUE)))
            .isInstanceOf(BusinessException.class).hasMessageContaining("не найдена");
    }
    @Test
    void submitsGradesAndReadsPersistedSolution() {
        enroll();
        var a = assignment();
        var s = assignments.submit(new SubmissionInput(student.id(), a.id(), "Решение"));
        assertThat(s.score()).isNull();
        assignments.grade(s.id(), new GradeInput(teacher.id(), 87, "Хорошо"));
        em.flush();
        em.clear();
        var saved = assignments.submissions(a.id(), student.id()).getFirst();
        assertThat(saved.score()).isEqualTo(87);
        assertThat(saved.feedback()).isEqualTo("Хорошо");
        assertThat(saved.status()).isEqualTo("GRADED");
    }
    @Test
    void preventsDuplicateSubmission() {
        enroll();
        var i = new SubmissionInput(student.id(), assignment().id(), "Решение");
        assignments.submit(i);
        assertThatThrownBy(() -> assignments.submit(i)).isInstanceOf(BusinessException.class);
    }
    @Test
    void refusesSubmissionWithoutEnrollment() {
        var a = assignment();
        assertThatThrownBy(() -> assignments.submit(new SubmissionInput(student.id(), a.id(), "Ответ")))
            .isInstanceOf(BusinessException.class).hasMessageContaining("не записан");
    }
    @Test
    void rejectsScoreAboveMaximum() {
        enroll();
        var a = assignment();
        var s = assignments.submit(new SubmissionInput(student.id(), a.id(), "Ответ"));
        assertThatThrownBy(() -> assignments.grade(s.id(), new GradeInput(teacher.id(), 101, "")))
            .isInstanceOf(BusinessException.class);
    }
    @Test
    void rejectsGradingByAnotherTeacher() {
        enroll();
        var other = users.create(new UserInput("Другой", UUID.randomUUID() + "@example.org", Role.TEACHER));
        var s = assignments.submit(new SubmissionInput(student.id(), assignment().id(), "Ответ"));
        assertThatThrownBy(() -> assignments.grade(s.id(), new GradeInput(other.id(), 10, "")))
            .isInstanceOf(BusinessException.class).hasMessageContaining("этого курса");
    }
    @Test
    void takesQuizAndPersistsCalculatedResult() {
        enroll();
        var q = quiz();
        var question = q.questions().getFirst();
        var result = quizzes.take(q.id(), new QuizAttemptInput(student.id(),
            List.of(new SelectedAnswer(question.id(), List.of(question.options().getFirst().id())))));
        em.flush();
        em.clear();
        assertThat(result.score()).isEqualTo(1);
        assertThat(result.percentage()).isEqualTo(100);
        assertThat(quizzes.results(student.id(), q.id())).hasSize(1);
        assertThat(quizSubmissionRepository.findById(result.id())).isPresent();
    }
    @Test
    void rejectsForeignQuestionInQuizAttempt() {
        enroll();
        var q = quiz();
        assertThatThrownBy(() -> quizzes.take(q.id(), new QuizAttemptInput(student.id(),
            List.of(new SelectedAnswer(Long.MAX_VALUE, List.of()))))).isInstanceOf(BusinessException.class);
    }
    @Test
    void rejectsQuizWithoutCorrectAnswers() {
        var input = new QuizInput(module.id(), "Неверный тест", 10, List.of(new QuestionInput(
            "Вопрос", Question.Type.SINGLE_CHOICE, List.of(new OptionInput("A", false), new OptionInput("B", false)))));
        assertThatThrownBy(() -> quizzes.create(input)).isInstanceOf(BusinessException.class);
    }
    @Test
    void validatesServiceInputsNotOnlyControllers() {
        assertThatThrownBy(() -> users.create(new UserInput("", "invalid", Role.STUDENT)))
            .isInstanceOf(ConstraintViolationException.class);
    }
    @Test
    void normalizesAndProtectsEmail() {
        assertThatThrownBy(() -> users.create(new UserInput("Дубликат", student.email().toUpperCase(), Role.STUDENT)))
            .isInstanceOf(BusinessException.class);
    }
    @Test
    void savesOneToOneProfile() {
        users.saveProfile(student.id(), new ProfileInput("Биография", ""));
        em.flush();
        em.clear();
        assertThat(users.profile(student.id()).bio()).isEqualTo("Биография");
    }
    @Test
    void keepsSharedManyToManyTagWhenDeletingCourse() {
        var tag = catalog.saveTag(null, new NamedInput("Tag-" + UUID.randomUUID()));
        catalog.updateCourse(course.id(), new CourseInput("С тегом", "", teacher.id(), category.id(),
            8, LocalDate.now(), List.of(tag.id())));
        em.flush();
        em.clear();
        catalog.deleteCourse(course.id());
        assertThat(catalog.tags()).extracting(NamedView::id).contains(tag.id());
    }
    @Test
    void makesReviewsUnique() {
        enroll();
        var review = new ReviewInput(student.id(), course.id(), 5, "Отлично");
        learning.review(review);
        assertThatThrownBy(() -> learning.review(review)).isInstanceOf(BusinessException.class);
    }
    @Test
    void exposesHealthWithoutFrontend() throws Exception {
        mvc.perform(get("/")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ok"));
        mvc.perform(get("/api/healthz")).andExpect(status().isOk());
        mvc.perform(get("/api/dashboard")).andExpect(status().isNotFound());
        mvc.perform(get("/api/progress")).andExpect(status().isNotFound());
        mvc.perform(put("/api/lessons/" + lesson.id() + "/complete").param("studentId", student.id().toString()))
            .andExpect(status().isNotFound());
        mvc.perform(get("/courses")).andExpect(status().isNotFound());
    }
    @Test
    void detectsTeacherScheduleConflicts() {
        var start = Instant.parse("2030-01-01T12:00:00Z");
        learning.saveSchedule(null, new ScheduleInput(lesson.id(), start, start.plusSeconds(3600), "Онлайн"));
        assertThatThrownBy(() -> learning.saveSchedule(null,
            new ScheduleInput(lesson.id(), start.plusSeconds(60), start.plusSeconds(7200), "Онлайн")))
            .isInstanceOf(BusinessException.class);
    }
    @Test
    void rejectsInvertedScheduleInterval() {
        var start = Instant.now();
        assertThatThrownBy(() -> learning.saveSchedule(null,
            new ScheduleInput(lesson.id(), start, start.minusSeconds(1), "Онлайн")))
            .isInstanceOf(BusinessException.class);
    }
    @Test
    void databaseEnforcesUniqueEnrollmentEvenWithoutService() {
        enroll();
        var e = new Enrollment();
        e.setCourse(em.getReference(Course.class, course.id()));
        e.setStudent(em.getReference(User.class, student.id()));
        assertThatThrownBy(() -> enrollmentRepository.saveAndFlush(e)).isInstanceOf(DataIntegrityViolationException.class);
    }
    @Test
    void apiReturns404AndValidation400() throws Exception {
        mvc.perform(get("/api/courses/9223372036854775807")).andExpect(status().isNotFound())
            .andExpect(jsonPath("$.message").exists());
        mvc.perform(post("/api/users").contentType("application/json")
            .content("{\"name\":\"\",\"email\":\"bad\",\"role\":\"STUDENT\"}"))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.email").exists());
    }
    @Test
    void apiUsesCorrectCreateUpdateDeleteStatuses() throws Exception {
        var result = mvc.perform(post("/api/users").contentType("application/json")
            .content(json.writeValueAsString(new UserInput("Новый", UUID.randomUUID() + "@example.org", Role.STUDENT))))
            .andExpect(status().isCreated()).andReturn();
        var created = json.readTree(result.getResponse().getContentAsString());
        long id = created.get("id").asLong();
        mvc.perform(put("/api/users/" + id).contentType("application/json")
            .content(json.writeValueAsString(new UserInput("Изменён", created.get("email").asText(), Role.STUDENT))))
            .andExpect(status().isOk());
        mvc.perform(delete("/api/users/" + id)).andExpect(status().isNoContent());
    }
    @Test
    void apiNeverLeaksQuizAnswerKeys() throws Exception {
        quiz();
        em.flush();
        em.clear();
        mvc.perform(get("/api/quizzes")).andExpect(status().isOk())
            .andExpect(jsonPath("$[0].questions[0].options[0].correct").doesNotExist());
    }
    @Test
    void unsubscribePreservesGradedWork() {
        var e = enrollments.enroll(new EnrollmentInput(course.id(), student.id()));
        var s = assignments.submit(new SubmissionInput(student.id(), assignment().id(), "Ответ"));
        assignments.grade(s.id(), new GradeInput(teacher.id(), 50, ""));
        enrollments.unenroll(e.id());
        em.flush();
        em.clear();
        assertThat(submissionRepository.findById(s.id())).isPresent();
    }
}
