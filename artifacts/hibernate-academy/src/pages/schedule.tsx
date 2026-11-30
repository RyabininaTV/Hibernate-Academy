import { useEffect, useMemo, useState, type FormEvent } from "react";
import { MapPin, Plus } from "lucide-react";
import { useCreateSchedule, useListSchedule } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CourseItemPicker } from "@/components/pickers";
import { PageHeader, ErrorState, EmptyState, RowsSkeleton, Field, TeacherOnly, fmtTime, useMutationFeedback } from "@/lib/common";
import { cn } from "@/lib/utils";

export default function Schedule() {
  const { data = [], isLoading, error, refetch } = useListSchedule();
  const [open, setOpen] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const now = Date.now();
  const groups = useMemo(() => {
    const sorted = [...data].filter((s) => showPast || new Date(s.endsAt).getTime() >= now).sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
    const m = new Map<string, typeof sorted>();
    sorted.forEach((s) => { const d = new Date(s.startsAt); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; m.set(k, [...(m.get(k) ?? []), s]); });
    return [...m.entries()];
  }, [data, showPast, now]);
  const t = new Date();
  const todayKey = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Занятия · LocalDateTime"
        title="Расписание"
        sub="Очные и онлайн-занятия по урокам курсов."
        actions={<>
          <Button variant="outline" onClick={() => setShowPast(!showPast)} data-testid="button-toggle-past">{showPast ? "Скрыть прошедшие" : "Показать прошедшие"}</Button>
          <TeacherOnly><Button onClick={() => setOpen(true)} data-testid="button-new-schedule"><Plus className="mr-1.5 h-4 w-4" /> Занятие</Button></TeacherOnly>
        </>}
      />
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> : isLoading ? <RowsSkeleton rows={5} /> : !groups.length ? (
        <EmptyState mark="schedule.stream().filter(upcoming) → ∅" title="Нет предстоящих занятий" text={data.length ? "Все занятия уже прошли — включите показ прошедших." : "Запланируйте первое занятие: выберите урок, время и аудиторию."} action={<TeacherOnly><Button onClick={() => setOpen(true)}>Запланировать</Button></TeacherOnly>} />
      ) : (
        <div className="stagger space-y-6">
          {groups.map(([day, items]) => {
            const d = new Date(day + "T00:00:00");
            const past = day < todayKey;
            return (
              <section key={day} className={cn("grid gap-3 md:grid-cols-[140px_1fr]", past && "opacity-60")}>
                <div className="md:sticky md:top-6 md:self-start">
                  <div className={cn("font-display text-3xl font-semibold", day === todayKey && "text-[hsl(var(--chart-2))]")}>{d.getDate()} {d.toLocaleDateString("ru-RU", { month: "short" })}</div>
                  <div className="text-xs capitalize text-muted-foreground">{day === todayKey ? "сегодня" : d.toLocaleDateString("ru-RU", { weekday: "long" })}</div>
                </div>
                <ul className="space-y-2">
                  {items.map((s) => (
                    <li key={s.id} className="grid grid-cols-[72px_1fr] gap-4 rounded-md border border-border bg-card p-4" data-testid={`row-schedule-${s.id}`}>
                      <div className="border-r border-border font-mono text-sm">
                        <div className="font-medium">{fmtTime(s.startsAt)}</div>
                        <div className="text-xs text-muted-foreground">{fmtTime(s.endsAt)}</div>
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium">{s.lessonTitle}</div>
                        <div className="text-sm text-muted-foreground">{s.courseTitle} · {s.teacherName}</div>
                        <div className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{s.location}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      <CreateScheduleDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

function CreateScheduleDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const m = useCreateSchedule();
  const fb = useMutationFeedback();
  const [courseId, setCourseId] = useState(0);
  const [lessonId, setLessonId] = useState(0);
  const [f, setF] = useState({ startsAt: "", endsAt: "", location: "" });
  useEffect(() => { if (open) { setF({ startsAt: "", endsAt: "", location: "" }); setLessonId(0); } }, [open]);
  const iso = (v: string) => new Date(v).toISOString();
  const bad = f.startsAt && f.endsAt && f.endsAt <= f.startsAt;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    m.mutate({ data: { lessonId, startsAt: iso(f.startsAt), endsAt: iso(f.endsAt), location: f.location } }, fb("Занятие добавлено", () => onOpenChange(false)));
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader><DialogTitle className="font-display text-2xl">Новое занятие</DialogTitle><DialogDescription>Занятие проводится по конкретному уроку.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <CourseItemPicker kind="lesson" idPrefix="sch" courseId={courseId} setCourseId={setCourseId} itemId={lessonId} setItemId={setLessonId} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Начало" htmlFor="s-start"><Input id="s-start" type="datetime-local" data-testid="input-schedule-start" value={f.startsAt} onChange={(e) => setF({ ...f, startsAt: e.target.value })} /></Field>
            <Field label="Окончание" htmlFor="s-end"><Input id="s-end" type="datetime-local" data-testid="input-schedule-end" value={f.endsAt} onChange={(e) => setF({ ...f, endsAt: e.target.value })} /></Field>
          </div>
          {bad && <p className="text-xs text-destructive">Окончание должно быть позже начала.</p>}
          <Field label="Место" htmlFor="s-loc"><Input id="s-loc" data-testid="input-schedule-location" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="Ауд. 412 или ссылка на звонок" /></Field>
          <DialogFooter><Button type="submit" disabled={!lessonId || !f.startsAt || !f.endsAt || !!bad || !f.location.trim() || m.isPending} data-testid="button-save-schedule">{m.isPending ? "Сохранение…" : "Добавить"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
