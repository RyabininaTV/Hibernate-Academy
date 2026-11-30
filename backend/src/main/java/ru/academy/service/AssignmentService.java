package ru.academy.service;

import jakarta.validation.Valid;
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
public class AssignmentService {
    private final References refs;
    private final AssignmentRepository assignments;
    private final SubmissionRepository submissions;

    public List<AssignmentView> list() { return assignments.findAll().stream().map(Views::assignment).toList(); }
    public AssignmentView get(Long id) { return Views.assignment(refs.assignment(id)); }
    @Transactional
    public AssignmentView save(Long id, @Valid AssignmentInput input) {
        var a = id == null ? new Assignment() : refs.assignment(id);
        if (id != null && !submissions.findByAssignmentId(id).isEmpty()) {
            throw BusinessException.conflict("Нельзя менять задание после отправки решений");
        }
        a.setLesson(refs.lesson(input.lessonId()));
        a.setTitle(input.title().trim());
        a.setDescription(input.description());
        a.setDueDate(input.dueDate());
        a.setMaxScore(input.maxScore());
        return Views.assignment(assignments.saveAndFlush(a));
    }
    @Transactional
    public void delete(Long id) {
        assignments.delete(refs.assignment(id));
        assignments.flush();
    }
    public List<SubmissionView> submissions(Long assignmentId, Long studentId) {
        var source = assignmentId != null ? submissions.findByAssignmentId(assignmentId)
            : studentId != null ? submissions.findByStudentId(studentId) : submissions.findAll();
        return source.stream().filter(s -> studentId == null || s.getStudent().getId().equals(studentId))
            .map(Views::submission).toList();
    }
    @Transactional
    public SubmissionView submit(@Valid SubmissionInput input) {
        var a = refs.assignment(input.assignmentId());
        refs.requireEnrollment(input.studentId(), a.getLesson().getModule().getCourse().getId());
        if (submissions.existsByStudentIdAndAssignmentId(input.studentId(), a.getId())) {
            throw BusinessException.conflict("Решение этого задания уже отправлено");
        }
        var s = new Submission();
        s.setAssignment(a);
        s.setStudent(refs.student(input.studentId()));
        s.setContent(input.content());
        submissions.saveAndFlush(s);
        log.info("Получено решение id={}", s.getId());
        return Views.submission(s);
    }
    @Transactional
    public SubmissionView grade(Long id, @Valid GradeInput input) {
        var s = submissions.findById(id).orElseThrow(() -> BusinessException.missing("Решение"));
        refs.teacher(input.teacherId());
        if (!s.getAssignment().getLesson().getModule().getCourse().getTeacher().getId().equals(input.teacherId())) {
            throw BusinessException.invalid("Оценивать работу может только преподаватель этого курса");
        }
        if (input.score() > s.getAssignment().getMaxScore()) {
            throw BusinessException.invalid("Оценка не может превышать максимальный балл");
        }
        s.setScore(input.score());
        s.setFeedback(input.feedback());
        log.info("Проверено решение id={}", id);
        return Views.submission(s);
    }
}
