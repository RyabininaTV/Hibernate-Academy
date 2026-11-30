import { useEffect, useState, type FormEvent } from "react";
import { CalendarClock, Plus, Send, CheckCheck } from "lucide-react";
import {
  getListSubmissionsQueryKey, useCreateAssignment, useGradeSubmission, useListAssignments, useListSubmissions, useSubmitAssignment,
  type Assignment, type Submission,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CourseItemPicker } from "@/components/pickers";
import { PageHeader, ErrorState, EmptyState, RowsSkeleton, Field, Pill, TeacherOnly, fmtDate, fmtDateTime, useIdentity, useMutationFeedback } from "@/lib/common";
import { cn } from "@/lib/utils";

export default function Assignments() {
  const { data: list = [], isLoading, error, refetch } = useListAssignments();
  const { me, isStudent, isTeacher } = useIdentity();
  const [sel, setSel] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitFor, setSubmitFor] = useState<Assignment | null>(null);
  const [gradeFor, setGradeFor] = useState<Submission | null>(null);

  const selected = list.find((a) => a.id === sel) ?? list[0];
  const subParams = isStudent && me ? { studentId: me.id } : selected ? { assignmentId: selected.id } : {};
  const subs = useListSubmissions(subParams, { query: { enabled: !!me, queryKey: getListSubmissionsQueryKey(subParams) } });
  const mySubs = isStudent ? subs.data ?? [] : [];
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Практика · @ManyToOne Lesson"
        title="Задания"
        sub={isTeacher ? "Создавайте задания к урокам и проверяйте присланные решения." : "Выберите задание, отправьте решение и следите за оценкой."}
        actions={<TeacherOnly><Button onClick={() => setCreateOpen(true)} data-testid="button-new-assignment"><Plus className="mr-1.5 h-4 w-4" /> Новое задание</Button></TeacherOnly>}
      />
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> : isLoading ? <RowsSkeleton rows={6} /> : !list.length ? (
        <EmptyState mark="assignments.size() == 0" title="Заданий пока нет" text="Задание привязывается к конкретному уроку курса и имеет срок и максимальный балл." action={<TeacherOnly><Button onClick={() => setCreateOpen(true)}>Создать задание</Button></TeacherOnly>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <ul className="stagger space-y-1.5" aria-label="Список заданий">
            {list.map((a) => {
              const overdue = a.dueDate.slice(0, 10) < today;
              const sub = mySubs.find((s) => s.assignmentId === a.id);
              return (
                <li key={a.id}>
                  <button
                    onClick={() => setSel(a.id)}
                    data-testid={`row-assignment-${a.id}`}
                    className={cn("w-full rounded-md border bg-card p-3.5 text-left transition-colors", selected?.id === a.id ? "border-primary ring-1 ring-primary" : "border-border hover:border-input")}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate font-medium">{a.title}</div>
                        <div className="truncate text-xs text-muted-foreground">{a.courseTitle} · {a.lessonTitle}</div>
                      </div>
                      {sub ? (sub.status === "GRADED" ? <Pill tone="green">{sub.score}/{sub.maxScore}</Pill> : <Pill tone="ochre">сдано</Pill>) : <Pill tone={overdue ? "red" : "muted"}>{overdue ? "срок прошёл" : `до ${fmtDate(a.dueDate)}`}</Pill>}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          {selected && (
            <section key={selected.id} className="rise space-y-5 rounded-md border border-border bg-card p-5 lg:sticky lg:top-6 lg:self-start" data-testid="panel-assignment">
              <div>
                <div className="font-mono text-[11px] text-muted-foreground">{selected.courseTitle} → {selected.lessonTitle}</div>
                <h2 className="font-display mt-1 text-2xl font-semibold">{selected.title}</h2>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> срок {fmtDate(selected.dueDate)}</span>
                  <span className="font-mono">макс. {selected.maxScore} баллов</span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm">{selected.description}</p>
              </div>
              {isStudent && me && (() => {
                const s = mySubs.find((x) => x.assignmentId === selected.id);
                return s ? <SubmissionCard s={s} /> : (
                  <Button onClick={() => setSubmitFor(selected)} data-testid="button-open-submit"><Send className="mr-1.5 h-4 w-4" /> Отправить решение</Button>
                );
              })()}
              {isTeacher && (
                <div>
                  <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Сдачи · {subs.data?.length ?? 0}</h3>
                  {subs.error ? <ErrorState error={subs.error} onRetry={() => subs.refetch()} /> : subs.isLoading ? <RowsSkeleton rows={2} /> : !subs.data?.length ? (
                    <p className="text-sm text-muted-foreground">Пока никто не сдал.</p>
                  ) : (
                    <ul className="space-y-2">
                      {subs.data.map((s) => (
                        <li key={s.id} className="rounded-sm border border-border p-3" data-testid={`row-submission-${s.id}`}>
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-sm font-medium">{s.studentName}<span className="ml-2 font-mono text-[11px] font-normal text-muted-foreground">{fmtDateTime(s.submittedAt)}</span></div>
                            {s.status === "GRADED" ? <Pill tone="green">{s.score}/{s.maxScore}</Pill> : (
                              <Button size="sm" variant="secondary" className="h-7" onClick={() => setGradeFor(s)} data-testid={`button-grade-${s.id}`}><CheckCheck className="mr-1 h-3.5 w-3.5" /> Оценить</Button>
                            )}
                          </div>
                          <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-sm bg-muted p-2 font-mono text-xs">{s.content}</pre>
                          {s.feedback && <p className="mt-2 text-xs text-muted-foreground">Отзыв: {s.feedback}</p>}
                          {s.status === "GRADED" && <button className="mt-1 text-xs text-primary hover:underline" onClick={() => setGradeFor(s)}>Изменить оценку</button>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      )}
      <CreateAssignmentDialog open={createOpen} onOpenChange={setCreateOpen} />
      <SubmitDialog a={submitFor} onClose={() => setSubmitFor(null)} />
      <GradeDialog s={gradeFor} onClose={() => setGradeFor(null)} />
    </div>
  );
}

function SubmissionCard({ s }: { s: Submission }) {
  return (
    <div className="rounded-sm border border-border bg-secondary/50 p-3" data-testid="card-my-submission">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">Ваше решение · {fmtDateTime(s.submittedAt)}</span>
        {s.status === "GRADED" ? <Pill tone="green">{s.score}/{s.maxScore}</Pill> : <Pill tone="ochre">на проверке</Pill>}
      </div>
      <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap font-mono text-xs">{s.content}</pre>
      {s.feedback && <p className="mt-2 border-t border-border pt-2 text-sm"><span className="text-muted-foreground">Отзыв преподавателя: </span>{s.feedback}</p>}
    </div>
  );
}

function CreateAssignmentDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const m = useCreateAssignment();
  const fb = useMutationFeedback();
  const [courseId, setCourseId] = useState(0);
  const [lessonId, setLessonId] = useState(0);
  const [f, setF] = useState({ title: "", description: "", dueDate: "", maxScore: "100" });
  useEffect(() => { if (open) { setF({ title: "", description: "", dueDate: "", maxScore: "100" }); setLessonId(0); } }, [open]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    m.mutate({ data: { lessonId, title: f.title, description: f.description, dueDate: f.dueDate, maxScore: Number(f.maxScore) } }, fb("Задание создано", () => onOpenChange(false)));
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle className="font-display text-2xl">Новое задание</DialogTitle><DialogDescription>Привяжите задание к уроку.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <CourseItemPicker kind="lesson" idPrefix="asg" courseId={courseId} setCourseId={setCourseId} itemId={lessonId} setItemId={setLessonId} />
          <Field label="Название" htmlFor="a-title"><Input id="a-title" data-testid="input-assignment-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Спроектировать маппинг Order ↔ OrderItem" /></Field>
          <Field label="Условие" htmlFor="a-desc"><Textarea id="a-desc" rows={5} data-testid="input-assignment-description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Срок сдачи" htmlFor="a-due"><Input id="a-due" type="date" data-testid="input-assignment-due" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></Field>
            <Field label="Максимальный балл" htmlFor="a-max"><Input id="a-max" type="number" min={1} data-testid="input-assignment-max" value={f.maxScore} onChange={(e) => setF({ ...f, maxScore: e.target.value })} /></Field>
          </div>
          <DialogFooter><Button type="submit" disabled={!lessonId || !f.title.trim() || !f.description.trim() || !f.dueDate || Number(f.maxScore) < 1 || m.isPending} data-testid="button-save-assignment">{m.isPending ? "Сохранение…" : "Создать"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SubmitDialog({ a, onClose }: { a: Assignment | null; onClose: () => void }) {
  const { me } = useIdentity();
  const m = useSubmitAssignment();
  const fb = useMutationFeedback();
  const [content, setContent] = useState("");
  return (
    <Dialog open={!!a} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader><DialogTitle className="font-display text-2xl">Решение</DialogTitle><DialogDescription>{a?.title}</DialogDescription></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); if (a && me) m.mutate({ data: { assignmentId: a.id, studentId: me.id, content } }, fb("Решение отправлено", () => { setContent(""); onClose(); })); }} className="space-y-4">
          <Field label="Код или ответ" htmlFor="s-content"><Textarea id="s-content" rows={12} className="font-mono text-xs" data-testid="input-submission-content" value={content} onChange={(e) => setContent(e.target.value)} placeholder={"@Entity\npublic class Order { ... }"} /></Field>
          <DialogFooter><Button type="submit" disabled={!content.trim() || m.isPending} data-testid="button-submit-assignment">{m.isPending ? "Отправка…" : "Отправить"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function GradeDialog({ s, onClose }: { s: Submission | null; onClose: () => void }) {
  const { me } = useIdentity();
  const m = useGradeSubmission();
  const fb = useMutationFeedback();
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  useEffect(() => { if (s) { setScore(s.score != null ? String(s.score) : ""); setFeedback(s.feedback ?? ""); } }, [s]);
  const n = Number(score);
  return (
    <Dialog open={!!s} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-display text-2xl">Оценка</DialogTitle><DialogDescription>{s?.studentName} · {s?.assignmentTitle}</DialogDescription></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); if (s && me) m.mutate({ id: s.id, data: { teacherId: me.id, score: n, feedback } }, fb("Оценка сохранена", onClose)); }} className="space-y-4">
          <Field label={`Балл из ${s?.maxScore ?? 0}`} htmlFor="g-score"><Input id="g-score" type="number" min={0} max={s?.maxScore} data-testid="input-grade-score" value={score} onChange={(e) => setScore(e.target.value)} /></Field>
          <Field label="Отзыв" htmlFor="g-fb"><Textarea id="g-fb" rows={4} data-testid="input-grade-feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Field>
          <DialogFooter><Button type="submit" disabled={score === "" || n < 0 || m.isPending} data-testid="button-save-grade">{m.isPending ? "Сохранение…" : "Сохранить оценку"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
