# REST API

Базовый путь `/api`. Запросы и ответы в JSON. Контракт основных операций для интерфейса находится в `lib/api-spec/openapi.yaml`; дополнительные учебные сервисы перечислены ниже.

## Справочники и структура

- `GET /users`, `POST /users`, `GET /users/{id}`, `PUT /users/{id}`, `DELETE /users/{id}`.
- `GET /users/{id}/profile`, `PUT /users/{id}/profile` — `{"bio":"О себе","avatarUrl":""}`.
- `GET /categories`, `POST /categories`, `PUT /categories/{id}`, `DELETE /categories/{id}` — `{"name":"Java"}`.
- `GET /tags`, `POST /tags`, `PUT /tags/{id}`, `DELETE /tags/{id}` — `{"name":"Hibernate"}`.
- `GET /courses`, `POST /courses`, `GET /courses/{id}`, `PUT /courses/{id}`, `DELETE /courses/{id}`.
- `POST /courses/{id}/modules`, `PUT /modules/{id}`, `DELETE /modules/{id}`.
- `POST /modules/{id}/lessons`, `PUT /lessons/{id}`, `DELETE /lessons/{id}`.

`PUT` заменяет данные редактируемой сущности, а не частично обновляет их. Изменение курса не удаляет его модули, уроки и записи студентов. Номера модулей уникальны в курсе; номера уроков — в модуле.

Пример создания пользователя:

```bash
curl -X POST http://localhost:8080/api/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Иван","email":"ivan@example.org","role":"STUDENT"}'
```

Пример курса (ID преподавателя и категории нужно взять из `GET /users` и `GET /categories`):

```json
{
  "title": "Основы Hibernate",
  "description": "Маппинг сущностей и жизненный цикл",
  "teacherId": 1,
  "categoryId": 1,
  "duration": 24,
  "startDate": "2027-02-01",
  "tagIds": [1, 2]
}
```

Модуль: `{"title":"Связи","description":"Отношения JPA","orderIndex":1}`.

Урок: `{"title":"ManyToOne","content":"Текст урока","videoUrl":"","orderIndex":1}`.

## Запись на курсы

- `GET /enrollments?courseId=1` — студенты курса.
- `GET /enrollments?studentId=3` — курсы студента.
- При одновременном указании фильтров применяется их пересечение.
- `POST /enrollments` — `{"courseId":1,"studentId":3}`.
- `DELETE /enrollments/{id}` — отписка, история не удаляется.

## Задания и решения

- `GET /assignments`, `GET /assignments/{id}`.
- `POST /assignments`, `PUT /assignments/{id}`:

```json
{
  "lessonId": 1,
  "title": "Реализуйте User",
  "description": "Добавьте уникальный email и репозиторий",
  "dueDate": "2027-02-07",
  "maxScore": 100
}
```

- `DELETE /assignments/{id}` — нельзя удалить задание с решениями.
- `GET /submissions?assignmentId=1&studentId=3` — фильтры необязательны.
- `POST /submissions` — `{"studentId":3,"assignmentId":1,"content":"Текст решения или ссылка"}`.
- `PUT /submissions/{id}/grade` — `{"teacherId":1,"score":85,"feedback":"Добавьте тест"}`.

Редактирование задания после первой сдачи запрещено: условие и максимальный балл не должны изменяться задним числом. Повторная отправка одного задания возвращает `409`. Перепроверка преподавателем допустима. В ответе решения `score=null`, пока оно не проверено.

## Тесты

- `GET /quizzes`, `GET /quizzes/{id}` — без флага `correct`.
- `POST /quizzes`:

```json
{
  "moduleId": 1,
  "title": "Основы JPA",
  "timeLimit": 15,
  "questions": [
    {
      "text": "Какая аннотация задаёт ключ?",
      "type": "SINGLE_CHOICE",
      "options": [
        {"text":"@Id","correct":true},
        {"text":"@Table","correct":false}
      ]
    }
  ]
}
```

Один тест на модуль. Вопрос `SINGLE_CHOICE` имеет ровно один правильный вариант; `MULTIPLE_CHOICE` — один или больше. Пустые вопросы, отсутствие правильных вариантов и менее двух вариантов отвергаются.

- `POST /quizzes/{id}/take`:

```json
{
  "studentId": 3,
  "answers": [
    {"questionId": 1, "optionIds": [1]},
    {"questionId": 2, "optionIds": [4, 5]}
  ]
}
```

ID вопросов и вариантов берутся из GET конкретного теста. Чужие вопросы/варианты, дубли вопросов/вариантов и несколько ответов на `SINGLE_CHOICE` дают `400`. Пропуск допустим и даёт ноль. Балл рассчитывается сервером; прислать собственный `score` нельзя.

- `GET /quiz-results?studentId=3&quizId=1` — результаты с `score`, `total`, `percentage`, `takenAt`.
- `DELETE /quizzes/{id}` — только если нет сохранённых результатов.

## Расписание, отзывы и прогресс

- `GET /schedule`, `POST /schedule`, `PUT /schedule/{id}`, `DELETE /schedule/{id}`.
- Время передаётся в ISO 8601 с часовым поясом; сервер хранит `Instant`:

```json
{
  "lessonId": 1,
  "startsAt": "2027-02-01T15:00:00Z",
  "endsAt": "2027-02-01T16:30:00Z",
  "location": "Онлайн"
}
```

- `GET /reviews`, `POST /reviews` — `{"studentId":3,"courseId":1,"rating":5,"comment":"Полезный курс"}`.
- `GET /progress?studentId=3`.
- `PUT /lessons/{id}/complete?studentId=3` — идемпотентная отметка изучения.
- `GET /dashboard` — число курсов, студентов, уроков, заданий, работ на проверку, попыток тестов, средний процент и последние решения.

Дополнительные профили/отзывы/прогресс доступны через API и сервисы; отдельные экраны редактирования для них не предусмотрены.

## Ошибки

```json
{
  "status": 400,
  "message": "Проверьте заполнение полей",
  "errors": {"email": "must be a well-formed email address"},
  "timestamp": "2027-02-01T12:00:00Z"
}
```

У Bean Validation сообщения могут быть на английском; общий текст понятен пользователю. Сервер не возвращает SQL, пароли и stack trace. `409` обозначает дубликат, зависимые данные или конфликт конкурентного изменения.

## Граница безопасности

Роли проверяются как бизнес-правила, а не как аутентификация. Нельзя считать `teacherId`/`studentId` безопасным разграничением доступа. Для настоящего многопользовательского размещения нужно связать эти действия с авторизованным субъектом, добавить контроль владения и ограничения доступа.
