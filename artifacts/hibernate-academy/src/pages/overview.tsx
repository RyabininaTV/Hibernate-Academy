import { Link } from "wouter";
import { ArrowUpRight } from "lucide-react";
import { useGetDashboard, useListSchedule } from "@workspace/api-client-react";
import { PageHeader, ErrorState, EmptyState, RowsSkeleton, Pill, fmtDateTime, fmtTime, useIdentity, roleLabel } from "@/lib/common";
import { Skeleton } from "@/components/ui/skeleton";

export default function Overview() {
  const { data, isLoading, error, refetch } = useGetDashboard();
  const sched = useListSchedule();
  const { me } = useIdentity();
  const upcoming = (sched.data ?? [])
    .filter((s) => new Date(s.endsAt).getTime() >= Date.now())
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 5);

  const stats = data
    ? [
        { k: "Курсы", v: data.courses, href: "/courses" },
        { k: "Студенты", v: data.students, href: "/students" },
        { k: "Уроки", v: data.lessons, href: "/courses" },
        { k: "Задания", v: data.assignments, href: "/assignments" },
        { k: "Ждут проверки", v: data.pendingSubmissions, href: "/assignments", hot: data.pendingSubmissions > 0 },
        { k: "Попытки тестов", v: data.quizAttempts, href: "/quizzes" },
      ]
    : [];

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="Сводка · SessionFactory"
        title={me ? `${me.name.split(" ")[0]}, вот состояние академии` : "Состояние академии"}
        sub={me ? `Вы действуете как ${roleLabel[me.role].toLowerCase()}. Цифры ниже — живые данные сервера.` : "Живые данные сервера по курсам, заданиям и тестам."}
      />
      {error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <section className="grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-[1.2fr_2fr]">
          <div className="flex flex-col justify-between bg-primary p-6 text-primary-foreground">
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-70">Средний балл тестов</div>
            {isLoading ? (
              <Skeleton className="mt-6 h-20 w-40 bg-primary-foreground/20" />
            ) : (
              <div className="mt-6">
                <div className="font-display text-7xl font-semibold tabular-nums" data-testid="text-average-score">
                  {(data?.averageQuizScore ?? 0).toFixed(1)}
                  <span className="text-3xl opacity-60">%</span>
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-primary-foreground/15">
                  <div className="h-full origin-left rounded-full bg-[hsl(var(--chart-2))] transition-transform duration-700" style={{ transform: `scaleX(${Math.min(1, (data?.averageQuizScore ?? 0) / 100)})` }} />
                </div>
              </div>
            )}
          </div>
          <div className="stagger grid grid-cols-2 gap-px bg-border sm:grid-cols-3">
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="bg-card p-5"><Skeleton className="h-10 w-16 bg-muted" /></div>)
              : stats.map((s) => (
                  <Link key={s.k} href={s.href} className="group bg-card p-5 transition-colors hover:bg-secondary" data-testid={`stat-${s.k}`}>
                    <div className="flex items-start justify-between text-xs text-muted-foreground">
                      {s.k}
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                    </div>
                    <div className={`font-display mt-2 text-4xl font-semibold tabular-nums ${s.hot ? "text-[hsl(var(--chart-2))]" : ""}`}>{s.v}</div>
                  </Link>
                ))}
          </div>
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-semibold">Последние сдачи</h2>
            <Link href="/assignments" className="text-xs text-primary underline-offset-4 hover:underline">Все задания</Link>
          </div>
          {isLoading ? (
            <RowsSkeleton rows={4} />
          ) : !data?.recentSubmissions.length ? (
            <EmptyState mark="SELECT * FROM submissions → 0" title="Сдач пока нет" text="Когда студенты отправят решения, они появятся здесь в порядке поступления." />
          ) : (
            <ul className="stagger divide-y divide-border rounded-md border border-border bg-card">
              {data.recentSubmissions.map((s) => (
                <li key={s.id} className="flex items-center gap-4 px-4 py-3" data-testid={`row-recent-${s.id}`}>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{s.assignmentTitle}</div>
                    <div className="text-xs text-muted-foreground">{s.studentName} · {fmtDateTime(s.submittedAt)}</div>
                  </div>
                  {s.status === "GRADED" ? (
                    <Pill tone="green">{s.score ?? 0}/{s.maxScore}</Pill>
                  ) : (
                    <Pill tone="ochre">на проверке</Pill>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-semibold">Ближайшие занятия</h2>
            <Link href="/schedule" className="text-xs text-primary underline-offset-4 hover:underline">Расписание</Link>
          </div>
          {sched.isLoading ? (
            <RowsSkeleton rows={3} />
          ) : sched.error ? (
            <ErrorState error={sched.error} onRetry={() => sched.refetch()} />
          ) : !upcoming.length ? (
            <EmptyState mark="schedule.isEmpty()" title="Занятий не запланировано" text="Добавьте занятие в расписании, чтобы оно появилось здесь." />
          ) : (
            <ol className="stagger space-y-2">
              {upcoming.map((s) => {
                const d = new Date(s.startsAt);
                return (
                  <li key={s.id} className="flex gap-3 rounded-md border border-border bg-card p-3">
                    <div className="w-12 shrink-0 border-r border-border pr-3 text-center">
                      <div className="font-display text-2xl font-semibold leading-none">{d.getDate()}</div>
                      <div className="mt-1 text-[10px] uppercase text-muted-foreground">{d.toLocaleDateString("ru-RU", { month: "short" })}</div>
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{s.lessonTitle}</div>
                      <div className="truncate text-xs text-muted-foreground">{s.courseTitle}</div>
                      <div className="mt-1 font-mono text-[11px] text-muted-foreground">{fmtTime(s.startsAt)}–{fmtTime(s.endsAt)} · {s.location}</div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
