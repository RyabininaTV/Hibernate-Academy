package ru.academy.config;

import java.time.*;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import ru.academy.dto.Inputs.*;
import ru.academy.dto.Views.*;
import ru.academy.entity.Question;
import ru.academy.entity.Role;
import ru.academy.repository.UserRepository;
import ru.academy.service.*;

@Component
@ConditionalOnProperty(name = "academy.demo-data", havingValue = "true")
@RequiredArgsConstructor
@Slf4j
public class DemoData implements CommandLineRunner {
    private final UserRepository userRepository;
    private final UserService users;
    private final CatalogService catalog;
    private final EnrollmentService enrollments;
    private final AssignmentService assignments;
    private final QuizService quizzes;
    private final LearningService learning;

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) { return; }
        var teacher = users.create(new UserInput("Александр Волков", "alex.volkov@example.org", Role.TEACHER));
        var teacher2 = users.create(new UserInput("Мария Соколова", "maria.sokolova@example.org", Role.TEACHER));
        var student = users.create(new UserInput("Анна Смирнова", "anna.smirnova@example.org", Role.STUDENT));
        var student2 = users.create(new UserInput("Дмитрий Козлов", "dmitry.kozlov@example.org", Role.STUDENT));
        var student3 = users.create(new UserInput("Екатерина Орлова", "kate.orlova@example.org", Role.STUDENT));
        var student4 = users.create(new UserInput("Михаил Попов", "mikhail.popov@example.org", Role.STUDENT));
        users.create(new UserInput("Администратор", "admin@example.org", Role.ADMIN));
        users.saveProfile(teacher.id(), new ProfileInput("Java-разработчик и преподаватель. Помогаю разобраться в ORM.", ""));
        users.saveProfile(student.id(), new ProfileInput("Изучаю Java и серверную разработку.", ""));
        var java = catalog.saveCategory(null, new NamedInput("Java-разработка"));
        var databases = catalog.saveCategory(null, new NamedInput("Базы данных"));
        var tag = catalog.saveTag(null, new NamedInput("Hibernate"));
        var tag2 = catalog.saveTag(null, new NamedInput("JPA"));
        var tag3 = catalog.saveTag(null, new NamedInput("PostgreSQL"));
        var today = LocalDate.now();
        var course = catalog.createCourse(new CourseInput("ORM и Hibernate: от основ к практике",
            "Разберитесь, как Java-объекты становятся записями в базе данных. От первых сущностей и связей до транзакций, ленивой загрузки и оптимизации запросов.",
            teacher.id(), java.id(), 48, today.minusDays(14), List.of(tag.id(), tag2.id())));
        var course2 = catalog.createCourse(new CourseInput("Spring Data JPA",
            "Репозитории, спецификации и проекции. Учимся строить надёжный слой доступа к данным в Spring Boot.",
            teacher2.id(), java.id(), 32, today.plusDays(7), List.of(tag2.id())));
        var course3 = catalog.createCourse(new CourseInput("PostgreSQL для Java-разработчика",
            "Проектирование реляционной модели, индексы, SQL-запросы и транзакции на практических примерах.",
            teacher.id(), databases.id(), 24, today.plusDays(14), List.of(tag3.id())));
        for (var s : List.of(student, student2, student3, student4)) {
            enrollments.enroll(new EnrollmentInput(course.id(), s.id()));
        }
        enrollments.enroll(new EnrollmentInput(course2.id(), student.id()));
        enrollments.enroll(new EnrollmentInput(course2.id(), student3.id()));
        var m1 = catalog.createModule(course.id(), new ModuleInput("Знакомство с ORM", "Архитектура Hibernate и жизненный цикл сущностей", 1));
        var m2 = catalog.createModule(course.id(), new ModuleInput("Связи между сущностями", "OneToOne, OneToMany и ManyToMany на практике", 2));
        var m3 = catalog.createModule(course.id(), new ModuleInput("Загрузка и оптимизация", "Lazy Loading, N+1, JOIN FETCH и EntityGraph", 3));
        var m4 = catalog.createModule(course2.id(), new ModuleInput("Репозитории Spring Data", "JpaRepository и производные запросы", 1));
        var m5 = catalog.createModule(course3.id(), new ModuleInput("Реляционная модель", "Таблицы, ключи и ограничения", 1));
        var l1 = lesson(m1.id(), "Что такое ORM и зачем он нужен", 1,
            "ORM (Object-Relational Mapping) связывает объекты Java с таблицами реляционной базы данных. JPA описывает стандарт, а Hibernate реализует его.\n\nEntityManager управляет жизненным циклом сущности. Состояния: transient, managed, detached и removed. Изменения managed-сущностей автоматически синхронизируются с базой при завершении транзакции (dirty checking).");
        lesson(m1.id(), "Первая сущность и EntityManager", 2,
            "Отметьте класс аннотацией @Entity, добавьте @Id и @GeneratedValue. Поля связываются с колонками через @Column. Работайте с EntityManager внутри транзакции; persist сохраняет новую сущность, find загружает существующую.");
        var l2 = lesson(m2.id(), "OneToMany и ManyToOne", 1,
            "Владеющая сторона хранит внешний ключ. Для связи Course → Module это Module.course с @ManyToOne. Обратная коллекция Course.modules использует mappedBy=\"course\".\n\nПри добавлении дочернего объекта поддерживайте обе стороны связи. Каскад PERSIST нужен для сохранения нового графа; REMOVE допустим только для зависимых сущностей.");
        lesson(m2.id(), "ManyToMany и промежуточная сущность", 2,
            "Для курса и тега достаточно @ManyToMany с таблицей course_tag. Для записи студента используйте Enrollment: дата записи и статус относятся к самой связи. Не задавайте CascadeType.REMOVE для общих тегов.");
        var l3 = lesson(m3.id(), "Ленивая загрузка и проблема N+1", 1,
            "Коллекция LAZY загружается при первом обращении, пока открыта Hibernate-сессия. После её закрытия обращение к неинициализированной коллекции вызывает LazyInitializationException.\n\nЗагружайте нужный граф в сервисной транзакции и возвращайте DTO. Для одного уровня коллекции используйте JOIN FETCH; не объединяйте несколько List-bag в одном fetch join. Batch fetching снижает количество дополнительных запросов.");
        lesson(m4.id(), "JpaRepository и CRUD", 1, "JpaRepository предоставляет save, findById, findAll и delete. Бизнес-правила и границы транзакций размещайте в сервисном слое.");
        lesson(m5.id(), "Первичные и внешние ключи", 1, "Первичный ключ идентифицирует строку, внешний поддерживает ссылочную целостность. UNIQUE предотвращает дубликаты, NOT NULL запрещает отсутствие значения.");
        var a1 = assignment(l1.id(), "Первая JPA-сущность", "Создайте сущность User с id, name и уникальным email. Добавьте репозиторий и проверьте сохранение и чтение пользователя.", today.plusDays(3));
        var a2 = assignment(l2.id(), "Связи курса и модулей", "Реализуйте двунаправленную связь Course — Module. Проверьте каскадное сохранение и запрет удаления связанных результатов.", today.plusDays(7));
        assignment(l3.id(), "Найдите и исправьте N+1", "Воспроизведите LazyInitializationException и исправьте загрузку с помощью JOIN FETCH. Сравните количество SQL-запросов.", today.plusDays(10));
        var s1 = assignments.submit(new SubmissionInput(student.id(), a1.id(), "Репозиторий: https://github.com/example/orm-practice\nРеализованы @Entity User, уникальный email и CRUD через JpaRepository."));
        assignments.grade(s1.id(), new GradeInput(teacher.id(), 92, "Хорошая работа. Дополните тест проверкой уникальности email."));
        assignments.submit(new SubmissionInput(student2.id(), a1.id(), "Добавил User, UserRepository и интеграционный тест сохранения в PostgreSQL."));
        assignments.submit(new SubmissionInput(student3.id(), a2.id(), "Реализованы Course и CourseModule, каскад PERSIST, LAZY и методы добавления модулей."));
        var quiz = quizzes.create(new QuizInput(m1.id(), "Основы ORM и JPA", 15, List.of(
            single("Что такое JPA?", "Спецификация доступа к данным Java", "Конкретная база данных", "HTTP-сервер"),
            single("Какое состояние имеет сущность после persist()?", "Managed", "Detached", "Removed"),
            single("Какая аннотация задаёт первичный ключ?", "@Id", "@Column", "@Table"))));
        quizzes.create(new QuizInput(m2.id(), "Связи между сущностями", 20, List.of(
            single("Где хранится внешний ключ при ManyToOne?", "На стороне ManyToOne", "Только в Java", "На обеих сторонах"),
            single("Для чего используется mappedBy?", "Для указания обратной стороны связи", "Для имени базы данных", "Для запуска миграций"))));
        quizzes.create(new QuizInput(m3.id(), "Загрузка данных", 10, List.of(
            single("Что решает JOIN FETCH?", "Загрузку связей в запросе", "Создание таблиц", "Шифрование данных"),
            single("Когда возникает LazyInitializationException?", "При чтении незагруженной связи вне сессии", "При каждом findById", "При создании таблицы"))));
        quizzes.take(quiz.id(), new QuizAttemptInput(student.id(), quiz.questions().stream()
            .map(q -> new SelectedAnswer(q.id(), List.of(q.options().getFirst().id()))).toList()));
        learning.completeLesson(l1.id(), student.id());
        learning.review(new ReviewInput(student.id(), course.id(), 5, "Понятные примеры и полезная практика со связями."));
        var firstClass = today.plusDays(1).atTime(16, 0).toInstant(ZoneOffset.UTC);
        learning.saveSchedule(null, new ScheduleInput(l2.id(), firstClass, firstClass.plusSeconds(5400), "Онлайн · семинар"));
        learning.saveSchedule(null, new ScheduleInput(l3.id(), firstClass.plusSeconds(86400), firstClass.plusSeconds(91800), "Онлайн · практика"));
        log.info("Демонстрационные данные учебной платформы созданы");
    }
    private LessonView lesson(Long moduleId, String title, int index, String content) {
        return catalog.createLesson(moduleId, new LessonInput(title, content, "", index));
    }
    private AssignmentView assignment(Long lessonId, String title, String description, LocalDate due) {
        return assignments.save(null, new AssignmentInput(lessonId, title, description, due, 100));
    }
    private QuestionInput single(String text, String correct, String wrong1, String wrong2) {
        return new QuestionInput(text, Question.Type.SINGLE_CHOICE, List.of(new OptionInput(correct, true),
            new OptionInput(wrong1, false), new OptionInput(wrong2, false)));
    }
}
