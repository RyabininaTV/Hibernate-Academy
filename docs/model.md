# Модель данных

17 сущностей JPA и 18 таблиц: `course_tag` — таблица связи, а не самостоятельная сущность.

| Сущность | Основные поля | Связи |
|---|---|---|
| User | id, name, email, role | 1–1 Profile; 1–M Course (teacher), Enrollment |
| Profile | id, bio, avatarUrl, user_id | 1–1 User, уникальный FK |
| Category | id, name | 1–M Course |
| Course | id, title, description, duration, startDate | M–1 User/Category; 1–M Module/Enrollment; M–M Tag |
| Tag | id, name | M–M Course через course_tag |
| Enrollment | id, enrollDate, status | M–1 User/Course; UNIQUE(student_id, course_id) |
| CourseModule | id, title, description, orderIndex | M–1 Course; 1–M Lesson; 1–1 Quiz |
| Lesson | id, title, content, videoUrl, orderIndex | M–1 Module; 1–M Assignment/LessonSchedule |
| Assignment | id, title, description, dueDate, maxScore | M–1 Lesson |
| Submission | id, content, submittedAt, score, feedback, version | M–1 Assignment/User; UNIQUE(student_id, assignment_id) |
| Quiz | id, title, timeLimit | 1–1 Module; 1–M Question |
| Question | id, text, type | M–1 Quiz; 1–M AnswerOption |
| AnswerOption | id, text, correct | M–1 Question |
| QuizSubmission | id, score, total, takenAt | M–1 Quiz/User |
| CourseReview | id, rating, comment, createdAt | M–1 Course/User; UNIQUE(student_id, course_id) |
| LessonProgress | id, completedAt | M–1 Lesson/User; UNIQUE(student_id, lesson_id) |
| LessonSchedule | id, startsAt, endsAt, location | M–1 Lesson |

Промежуточная сущность Enrollment вместо прямой M–M нужна для даты записи и статуса. Для тегов достаточно `@ManyToMany`. `CourseModule` используется вместо `Module`, чтобы избежать конфликта с `java.lang.Module`. Даты занятий и результатов — `Instant` (UTC), даты старта курса и дедлайнов — `LocalDate`.

```mermaid
erDiagram
    USER ||--o| PROFILE : has
    USER ||--o{ COURSE : teaches
    CATEGORY ||--o{ COURSE : contains
    COURSE }o--o{ TAG : tagged
    USER ||--o{ ENROLLMENT : registers
    COURSE ||--o{ ENROLLMENT : accepts
    COURSE ||--o{ COURSE_MODULE : contains
    COURSE_MODULE ||--o{ LESSON : contains
    COURSE_MODULE ||--o| QUIZ : tests
    LESSON ||--o{ ASSIGNMENT : assigns
    LESSON ||--o{ LESSON_SCHEDULE : scheduled
    ASSIGNMENT ||--o{ SUBMISSION : receives
    USER ||--o{ SUBMISSION : submits
    QUIZ ||--o{ QUESTION : contains
    QUESTION ||--o{ ANSWER_OPTION : offers
    QUIZ ||--o{ QUIZ_SUBMISSION : receives
    USER ||--o{ QUIZ_SUBMISSION : takes
    COURSE ||--o{ COURSE_REVIEW : receives
    USER ||--o{ COURSE_REVIEW : writes
    LESSON ||--o{ LESSON_PROGRESS : completed
    USER ||--o{ LESSON_PROGRESS : records
```

## Владение и каскады

Владеющая сторона двунаправленных связей содержит FK. Например, `CourseModule.course` — владеющая, `Course.modules` — обратная (`mappedBy`). Владение тегами — у `Course`.

- User → Profile: `ALL`, `orphanRemoval`.
- Course → CourseModule → Lesson → Assignment / LessonSchedule: `ALL`, `orphanRemoval`.
- CourseModule → Quiz → Question → AnswerOption: `ALL`, `orphanRemoval`.
- Общие справочники и преподаватели: без каскадного удаления.
- Enrollment, Submission, QuizSubmission, CourseReview, LessonProgress ссылаются на родителей, но не каскадируют удаление родителей.

Таким образом, удаление неиспользуемого курса удаляет его контент. Если есть учебная история, FK блокирует удаление, а транзакция откатывается целиком. Изменение оценки защищено также `@Version`: конкурентное обновление не должно незаметно перезаписывать чужую проверку.

## План реализации

1. Определить сущности, владение связями, обязательность полей и уникальность.
2. Создать JPA-модель и репозитории, настроить PostgreSQL и профили.
3. Реализовать транзакционные сервисы и DTO.
4. Добавить курсы, структуру, запись студентов.
5. Добавить задания, проверку работ, тесты и подсчёт результатов.
6. Реализовать API, валидацию, расписание и демонстрационные данные.
7. Подключить интерфейс к API.
8. Проверить CRUD, каскады, lazy loading, негативные сценарии.
9. Подготовить инструкции, CI и локальную сборку.
