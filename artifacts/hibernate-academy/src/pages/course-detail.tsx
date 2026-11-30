import { useState, type FormEvent } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Pencil, Plus, PlayCircle, UserMinus, UserPlus } from "lucide-react";
import {
  getGetCourseQueryKey, getListEnrollmentsQueryKey, useCreateLesson, useCreateModule, useEnrollStudent, useGetCourse, useListEnrollments, useUnenrollStudent,
  type CourseModule,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { CourseFormDialog } from "@/components/course-form";
import { ErrorState, EmptyState, Field, Pill, TeacherOnly, fmtDate, useIdentity, useMutationFeedback } from "@/lib/common";
import { cn } from "@/lib/utils";

export default function CourseDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { me, isStudent } = useIdentity();
  const { data: c, isLoading, error, refetch } = useGetCourse(id, { query: { enabled: !!id, queryKey: getGetCourseQueryKey(id) } });
  const enrollParams = { courseId: id };
  const enrolls = useListEnrollments(enrollParams, { query: { enabled: !!id, queryKey: getListEnrollmentsQueryKey(enrollParams) } });
  const enroll = useEnrollStudent();
  const unenroll = useUnenrollStudent();
  const fb = useMutationFeedback();
  const [editOpen, setEditOpen] = useState(false);
  const [modOpen, setModOpen] = useState(false);
  const [lessonFor, setLessonFor] = useState<CourseModule | null>(null);
  const [activeLesson, setActiveLesson] = useState<number | null>(null);

  if (error) return <div className="space-y-4"><BackLink /><ErrorState error={error} onRetry={() => refetch()} /></div>;
  if (isLoading || !c)
    return <div className="space-y-4"><BackLink /><Skeleton className="h-10 w-2/3 bg-muted" /><Skeleton className="h-24 bg-muted" /><Skeleton className="h-64 bg-muted" /></div>;

  const mine = enrolls.data?.find((e) => e.studentId === me?.id);
  const modules = [...c.modules].sort((a, b) => a.orderIndex - b.orderIndex);
  const allLessons = modules.flatMap((m) => [...m.lessons].sort((a, b) => a.orderIndex - b.orderIndex).map((l) => ({ ...l, m })));
  const current = allLessons.find((l) => l.id === activeLesson) ?? allLessons[0];

  return (
    <div className="space-y-8">
      <BackLink />
      <header className="rise grid gap-6 border-b border-border pb-8 lg:grid-cols-[1fr_auto]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="ink">{c.categoryName}</Pill>
            {c.tags.map((t) => <span key={t} className="font-mono text-[11px] text-muted-foreground">#{t}</span>)}
          </div>
          <h1 className="font-display mt-3 text-3xl font-semibold leading-tight md:text-5xl" data-testid="text-course-title">{c.title}</h1>
          <p className="mt-3 max-w-3xl text-muted-foreground">{c.description}</p>
          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div><dt className="text-xs text-muted-foreground">Преподаватель</dt><dd>{c.teacherName}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Старт</dt><dd>{fmtDate(c.startDate)}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Объём</dt><dd className="font-mono">{c.duration} ч · {c.moduleCount} мод. · {c.lessonCount} ур.</dd></div>
            <div><dt className="text-xs text-muted-foreground">Студентов</dt><dd className="font-mono" data-testid="text-student-count">{c.studentCount}</dd></div>
          </dl>
        </div>
        <div className="flex flex-wrap items-start gap-2 lg:flex-col lg:items-stretch">
          {isStudent && me && (
            mine ? (
              <Button variant="outline" disabled={unenroll.isPending} onClick={() => unenroll.mutate({ id: mine.id }, fb("Вы отписаны от курса"))} data-testid="button-unenroll">
                <UserMinus className="mr-1.5 h-4 w-4" /> {unenroll.isPending ? "Отписка…" : "Отписаться"}
              </Button>
            ) : (
              <Button disabled={enroll.isPending || enrolls.isLoading} onClick={() => enroll.mutate({ data: { courseId: c.id, studentId: me.id } }, fb("Вы записаны на курс"))} data-testid="button-enroll">
                <UserPlus className="mr-1.5 h-4 w-4" /> {enroll.isPending ? "Запись…" : "Записаться"}
              </Button>
            )
          )}
          {mine && <Pill tone="green" className="justify-center py-1">записан с {fmtDate(mine.enrollDate)}</Pill>}
          <TeacherOnly>
            <Button variant="outline" onClick={() => setEditOpen(true)} data-testid="button-edit-course"><Pencil className="mr-1.5 h-4 w-4" /> Редактировать</Button>
            <Button variant="secondary" onClick={() => setModOpen(true)} data-testid="button-add-module"><Plus className="mr-1.5 h-4 w-4" /> Модуль</Button>
          </TeacherOnly>
        </div>
      </header>

      {!modules.length ? (
        <EmptyState mark="@OneToMany(mappedBy = &quot;course&quot;) → []" title="В курсе пока нет модулей" text="Добавьте первый модуль, затем наполните его уроками." action={<TeacherOnly><Button onClick={() => setModOpen(true)}>Добавить модуль</Button></TeacherOnly>} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
          <nav aria-label="Программа курса" className="space-y-5 lg:sticky lg:top-6 lg:self-start">
            {modules.map((m) => (
              <section key={m.id} data-testid={`module-${m.id}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] text-[hsl(var(--chart-2))]">Модуль {String(m.orderIndex).padStart(2, "0")}</div>
                    <h3 className="font-display text-base font-semibold leading-snug">{m.title}</h3>
                    {m.description && <p className="mt-0.5 text-xs text-muted-foreground">{m.description}</p>}
                  </div>
                  <TeacherOnly>
                    <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" aria-label={`Добавить урок в модуль ${m.title}`} onClick={() => setLessonFor(m)} data-testid={`button-add-lesson-${m.id}`}><Plus className="h-4 w-4" /></Button>
                  </TeacherOnly>
                </div>
                <ol className="mt-2 border-l border-border">
                  {[...m.lessons].sort((a, b) => a.orderIndex - b.orderIndex).map((l) => (
                    <li key={l.id}>
                      <button
                        onClick={() => setActiveLesson(l.id)}
                        data-testid={`button-lesson-${l.id}`}
                        className={cn("-ml-px flex w-full items-baseline gap-2 border-l-2 py-1.5 pl-3 text-left text-sm transition-colors", current?.id === l.id ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:border-input hover:text-foreground")}
                      >
                        <span className="font-mono text-[10px]">{m.orderIndex}.{l.orderIndex}</span>
                        <span>{l.title}</span>
                      </button>
                    </li>
                  ))}
                  {!m.lessons.length && <li className="py-1.5 pl-3 text-xs italic text-muted-foreground">Уроков пока нет</li>}
                </ol>
              </section>
            ))}
          </nav>
          <article className="min-w-0 rounded-md border border-border bg-card p-6 md:p-8" data-testid="panel-lesson">
            {current ? (
              <div key={current.id} className="rise">
                <div className="font-mono text-[11px] text-muted-foreground">{current.m.title} · урок {current.m.orderIndex}.{current.orderIndex}</div>
                <h2 className="font-display mt-1 text-2xl font-semibold">{current.title}</h2>
                {current.videoUrl && (
                  <a href={current.videoUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm text-primary underline-offset-4 hover:underline" data-testid="link-video">
                    <PlayCircle className="h-4 w-4" /> Видео к уроку
                  </a>
                )}
                <div className="prose prose-sm mt-5 max-w-none whitespace-pre-wrap font-[inherit] prose-code:font-mono">{current.content || "Содержание урока не заполнено."}</div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Добавьте уроки в модули, чтобы читать их содержание здесь.</p>
            )}
          </article>
        </div>
      )}

      <TeacherOnly>
        <section>
          <h2 className="font-display mb-3 text-xl font-semibold">Записанные студенты</h2>
          {enrolls.error ? <ErrorState error={enrolls.error} onRetry={() => enrolls.refetch()} /> : !enrolls.data?.length ? (
            <p className="text-sm text-muted-foreground">{enrolls.isLoading ? "Загрузка…" : "Пока никто не записан."}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {enrolls.data.map((e) => (
                <li key={e.id} className="flex items-center gap-2 rounded-sm border border-border bg-card py-1 pl-2.5 pr-1 text-sm">
                  {e.studentName} <Pill>{e.status}</Pill>
                  <Button size="icon" variant="ghost" className="h-6 w-6" aria-label={`Отчислить ${e.studentName}`} onClick={() => unenroll.mutate({ id: e.id }, fb("Запись удалена"))}><UserMinus className="h-3.5 w-3.5" /></Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </TeacherOnly>

      <CourseFormDialog open={editOpen} onOpenChange={setEditOpen} course={c} />
      <ModuleDialog open={modOpen} onOpenChange={setModOpen} courseId={c.id} nextIndex={modules.length + 1} />
      <LessonDialog module={lessonFor} onClose={() => setLessonFor(null)} />
    </div>
  );
}

function BackLink() {
  return <Link href="/courses" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground" data-testid="link-back-courses"><ArrowLeft className="h-4 w-4" /> Каталог</Link>;
}

function ModuleDialog({ open, onOpenChange, courseId, nextIndex }: { open: boolean; onOpenChange: (o: boolean) => void; courseId: number; nextIndex: number }) {
  const m = useCreateModule();
  const fb = useMutationFeedback();
  const [f, setF] = useState({ title: "", description: "", orderIndex: "" });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    m.mutate({ id: courseId, data: { title: f.title, description: f.description, orderIndex: Number(f.orderIndex || nextIndex) } }, fb("Модуль добавлен", () => { onOpenChange(false); setF({ title: "", description: "", orderIndex: "" }); }));
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-display text-2xl">Новый модуль</DialogTitle><DialogDescription>Модуль группирует уроки и тесты.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Название" htmlFor="m-title"><Input id="m-title" data-testid="input-module-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ассоциации и каскады" required /></Field>
          <Field label="Описание" htmlFor="m-desc"><Textarea id="m-desc" data-testid="input-module-description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <Field label="Порядковый номер" htmlFor="m-ord"><Input id="m-ord" type="number" min={1} placeholder={String(nextIndex)} data-testid="input-module-order" value={f.orderIndex} onChange={(e) => setF({ ...f, orderIndex: e.target.value })} /></Field>
          <DialogFooter><Button type="submit" disabled={!f.title.trim() || m.isPending} data-testid="button-save-module">{m.isPending ? "Сохранение…" : "Добавить модуль"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LessonDialog({ module, onClose }: { module: CourseModule | null; onClose: () => void }) {
  const l = useCreateLesson();
  const fb = useMutationFeedback();
  const [f, setF] = useState({ title: "", content: "", videoUrl: "", orderIndex: "" });
  const next = (module?.lessons.length ?? 0) + 1;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!module) return;
    l.mutate(
      { id: module.id, data: { title: f.title, content: f.content, videoUrl: f.videoUrl.trim() || undefined, orderIndex: Number(f.orderIndex || next) } },
      fb("Урок добавлен", () => { onClose(); setF({ title: "", content: "", videoUrl: "", orderIndex: "" }); }),
    );
  };
  return (
    <Dialog open={!!module} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle className="font-display text-2xl">Новый урок</DialogTitle><DialogDescription>Модуль: {module?.title}</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <Field label="Название" htmlFor="l-title"><Input id="l-title" data-testid="input-lesson-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="FetchType.LAZY против EAGER" required /></Field>
            <Field label="Номер" htmlFor="l-ord"><Input id="l-ord" type="number" min={1} placeholder={String(next)} data-testid="input-lesson-order" value={f.orderIndex} onChange={(e) => setF({ ...f, orderIndex: e.target.value })} /></Field>
          </div>
          <Field label="Содержание" htmlFor="l-content"><Textarea id="l-content" rows={9} className="font-mono text-xs" data-testid="input-lesson-content" value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} /></Field>
          <Field label="Ссылка на видео (необязательно)" htmlFor="l-video"><Input id="l-video" type="url" data-testid="input-lesson-video" value={f.videoUrl} onChange={(e) => setF({ ...f, videoUrl: e.target.value })} placeholder="https://" /></Field>
          <DialogFooter><Button type="submit" disabled={!f.title.trim() || l.isPending} data-testid="button-save-lesson">{l.isPending ? "Сохранение…" : "Добавить урок"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
