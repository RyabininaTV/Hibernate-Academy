import { useEffect, useState, type FormEvent } from "react";
import { Clock, Plus, Trash2, Play } from "lucide-react";
import {
  getListQuizResultsQueryKey, useCreateQuiz, useListQuizResults, useListQuizzes, useTakeQuiz,
  type Quiz, type QuizResult, type QuestionInput,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CourseItemPicker } from "@/components/pickers";
import { PageHeader, ErrorState, EmptyState, RowsSkeleton, Field, Pill, NativeSelect, TeacherOnly, fmtDateTime, useIdentity, useMutationFeedback, errMsg, plural } from "@/lib/common";
import { cn } from "@/lib/utils";

export default function Quizzes() {
  const { data: quizzes = [], isLoading, error, refetch } = useListQuizzes();
  const { me, isStudent } = useIdentity();
  const [taking, setTaking] = useState<Quiz | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [quizFilter, setQuizFilter] = useState(0);
  const params = { ...(isStudent && me ? { studentId: me.id } : {}), ...(quizFilter ? { quizId: quizFilter } : {}) };
  const results = useListQuizResults(params, { query: { queryKey: getListQuizResultsQueryKey(params) } });

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="Проверка знаний · HQL"
        title="Тесты"
        sub="Ответы проверяет сервер: правильные варианты никогда не передаются в браузер."
        actions={<TeacherOnly><Button onClick={() => setCreateOpen(true)} data-testid="button-new-quiz"><Plus className="mr-1.5 h-4 w-4" /> Новый тест</Button></TeacherOnly>}
      />
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> : isLoading ? <RowsSkeleton rows={3} /> : !quizzes.length ? (
        <EmptyState mark="quizRepository.findAll() → []" title="Тестов пока нет" text="Тест принадлежит модулю курса и содержит вопросы с одним или несколькими верными ответами." action={<TeacherOnly><Button onClick={() => setCreateOpen(true)}>Создать тест</Button></TeacherOnly>} />
      ) : (
        <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quizzes.map((q) => (
            <article key={q.id} className="flex flex-col rounded-md border border-border bg-card p-4" data-testid={`card-quiz-${q.id}`}>
              <div className="font-mono text-[11px] text-muted-foreground">{q.courseTitle}</div>
              <h2 className="font-display mt-1 text-lg font-semibold leading-snug">{q.title}</h2>
              <div className="mt-2 flex gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{q.timeLimit} мин</span>
                <span>{q.questions.length} {plural(q.questions.length, "вопрос", "вопроса", "вопросов")}</span>
              </div>
              <div className="mt-4 flex gap-2 pt-1">
                {isStudent && <Button size="sm" onClick={() => setTaking(q)} disabled={!q.questions.length} data-testid={`button-take-quiz-${q.id}`}><Play className="mr-1 h-3.5 w-3.5" /> Пройти</Button>}
                <Button size="sm" variant="ghost" onClick={() => setQuizFilter(q.id)}>Результаты</Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-display text-xl font-semibold">{isStudent ? "Мои результаты" : "Результаты"}</h2>
          <NativeSelect aria-label="Фильтр по тесту" value={quizFilter || ""} onChange={(e) => setQuizFilter(Number(e.target.value))} className="w-auto min-w-48" data-testid="select-results-quiz">
            <option value="">Все тесты</option>
            {quizzes.map((q) => <option key={q.id} value={q.id}>{q.title}</option>)}
          </NativeSelect>
        </div>
        {results.error ? <ErrorState error={results.error} onRetry={() => results.refetch()} /> : results.isLoading ? <RowsSkeleton rows={3} /> : !results.data?.length ? (
          <EmptyState mark="results.isEmpty()" title="Попыток нет" text={isStudent ? "Пройдите тест, и результат сохранится здесь." : "Как только студенты пройдут тесты, результаты появятся здесь."} />
        ) : (
          <div className="overflow-x-auto rounded-md border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr><th className="px-4 py-2 font-medium">Тест</th><th className="px-4 py-2 font-medium">Студент</th><th className="px-4 py-2 font-medium">Баллы</th><th className="px-4 py-2 font-medium">Результат</th><th className="px-4 py-2 font-medium">Когда</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {results.data.map((r) => (
                  <tr key={r.id} data-testid={`row-result-${r.id}`}>
                    <td className="px-4 py-2.5">{r.quizTitle}</td>
                    <td className="px-4 py-2.5">{r.studentName}</td>
                    <td className="px-4 py-2.5 font-mono">{r.score}/{r.total}</td>
                    <td className="px-4 py-2.5"><ScoreBar p={r.percentage} /></td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{fmtDateTime(r.takenAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <TakeQuizDialog quiz={taking} onClose={() => setTaking(null)} />
      <CreateQuizDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}

function ScoreBar({ p }: { p: number }) {
  const tone = p >= 75 ? "var(--chart-3)" : p >= 50 ? "var(--chart-2)" : "var(--destructive)";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"><div className="h-full origin-left rounded-full" style={{ transform: `scaleX(${Math.min(1, p / 100)})`, background: `hsl(${tone})` }} /></div>
      <span className="font-mono text-xs">{p.toFixed(1)}%</span>
    </div>
  );
}

function TakeQuizDialog({ quiz, onClose }: { quiz: Quiz | null; onClose: () => void }) {
  const { me } = useIdentity();
  const take = useTakeQuiz();
  const fb = useMutationFeedback();
  const [ans, setAns] = useState<Record<number, number[]>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!quiz) return;
    setAns({}); setResult(null); setLeft(quiz.timeLimit * 60);
    const t = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(t);
  }, [quiz]);
  if (!quiz) return null;
  const answered = quiz.questions.filter((q) => ans[q.id]?.length).length;
  const submit = () => {
    if (!me) return;
    const f = fb("Ответы отправлены");
    take.mutate(
      { id: quiz.id, data: { studentId: me.id, answers: quiz.questions.map((q) => ({ questionId: q.id, optionIds: ans[q.id] ?? [] })) } },
      { onSuccess: (r) => { f.onSuccess(); setResult(r); }, onError: f.onError },
    );
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{quiz.title}</DialogTitle>
          <DialogDescription className="flex items-center gap-3">
            <span>{answered}/{quiz.questions.length} отвечено</span>
            {!result && <span className={cn("font-mono", left < 60 && "text-destructive")} aria-live="polite">{String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</span>}
          </DialogDescription>
        </DialogHeader>
        {result ? (
          <div className="rise py-6 text-center" data-testid="panel-quiz-result">
            <div className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Результат</div>
            <div className="font-display mt-2 text-6xl font-semibold">{result.percentage.toFixed(1)}%</div>
            <div className="mt-2 text-sm text-muted-foreground">{result.score} из {result.total} баллов</div>
            <Button className="mt-6" onClick={onClose}>Готово</Button>
          </div>
        ) : (
          <>
            <ol className="space-y-5">
              {quiz.questions.map((q, i) => (
                <li key={q.id}>
                  <fieldset>
                    <legend className="text-sm font-medium"><span className="mr-2 font-mono text-xs text-muted-foreground">{i + 1}.</span>{q.text}</legend>
                    <div className="mt-1 text-[11px] text-muted-foreground">{q.type === "MULTIPLE_CHOICE" ? "Несколько вариантов" : "Один вариант"}</div>
                    <div className="mt-2 space-y-1.5">
                      {q.options.map((o) => {
                        const on = ans[q.id]?.includes(o.id) ?? false;
                        return (
                          <label key={o.id} className={cn("flex cursor-pointer items-center gap-3 rounded-sm border px-3 py-2 text-sm transition-colors", on ? "border-primary bg-primary/5" : "border-border hover:bg-secondary")}>
                            <input
                              type={q.type === "MULTIPLE_CHOICE" ? "checkbox" : "radio"}
                              name={`q-${q.id}`}
                              checked={on}
                              data-testid={`option-${o.id}`}
                              className="accent-[hsl(var(--primary))]"
                              onChange={() => setAns((p) => ({
                                ...p,
                                [q.id]: q.type === "MULTIPLE_CHOICE" ? (on ? p[q.id].filter((x) => x !== o.id) : [...(p[q.id] ?? []), o.id]) : [o.id],
                              }))}
                            />
                            {o.text}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </li>
              ))}
            </ol>
            {take.error && <p className="text-sm text-destructive">{errMsg(take.error)}</p>}
            <DialogFooter>
              <Button variant="ghost" onClick={onClose}>Отмена</Button>
              <Button onClick={submit} disabled={take.isPending || !me} data-testid="button-submit-quiz">{take.isPending ? "Проверка…" : "Отправить ответы"}</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const blankQ = (): QuestionInput => ({ text: "", type: "SINGLE_CHOICE", options: [{ text: "", correct: true }, { text: "", correct: false }] });

function CreateQuizDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const m = useCreateQuiz();
  const fb = useMutationFeedback();
  const [courseId, setCourseId] = useState(0);
  const [moduleId, setModuleId] = useState(0);
  const [title, setTitle] = useState("");
  const [timeLimit, setTimeLimit] = useState("15");
  const [qs, setQs] = useState<QuestionInput[]>([blankQ()]);
  useEffect(() => { if (open) { setTitle(""); setTimeLimit("15"); setQs([blankQ()]); setModuleId(0); } }, [open]);
  const upd = (i: number, q: QuestionInput) => setQs(qs.map((x, j) => (j === i ? q : x)));
  const valid = moduleId && title.trim() && Number(timeLimit) >= 1 && qs.length && qs.every((q) => q.text.trim() && q.options.length >= 2 && q.options.every((o) => o.text.trim()) && q.options.some((o) => o.correct));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    m.mutate({ data: { moduleId, title, timeLimit: Number(timeLimit), questions: qs } }, fb("Тест создан", () => onOpenChange(false)));
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle className="font-display text-2xl">Новый тест</DialogTitle><DialogDescription>Отметьте верные варианты — они хранятся только на сервере.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <CourseItemPicker kind="module" idPrefix="quiz" courseId={courseId} setCourseId={setCourseId} itemId={moduleId} setItemId={setModuleId} />
          <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
            <Field label="Название" htmlFor="q-title"><Input id="q-title" data-testid="input-quiz-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Состояния сущности и контекст персистентности" /></Field>
            <Field label="Лимит, мин" htmlFor="q-time"><Input id="q-time" type="number" min={1} data-testid="input-quiz-time" value={timeLimit} onChange={(e) => setTimeLimit(e.target.value)} /></Field>
          </div>
          <ol className="space-y-4">
            {qs.map((q, i) => (
              <li key={i} className="rounded-md border border-border bg-secondary/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted-foreground">Вопрос {i + 1}</span>
                  <div className="flex items-center gap-1">
                    <NativeSelect aria-label="Тип вопроса" className="h-7 w-auto text-xs" value={q.type} onChange={(e) => {
                      const type = e.target.value as QuestionInput["type"];
                      let seen = false;
                      upd(i, { ...q, type, options: type === "SINGLE_CHOICE" ? q.options.map((o) => { const c = o.correct && !seen; if (c) seen = true; return { ...o, correct: c }; }) : q.options });
                    }}>
                      <option value="SINGLE_CHOICE">Один ответ</option>
                      <option value="MULTIPLE_CHOICE">Несколько</option>
                    </NativeSelect>
                    {qs.length > 1 && <Button type="button" size="icon" variant="ghost" className="h-7 w-7" aria-label="Удалить вопрос" onClick={() => setQs(qs.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></Button>}
                  </div>
                </div>
                <Textarea aria-label={`Текст вопроса ${i + 1}`} rows={2} className="mt-2 bg-card" value={q.text} onChange={(e) => upd(i, { ...q, text: e.target.value })} data-testid={`input-question-${i}`} />
                <div className="mt-2 space-y-1.5">
                  {q.options.map((o, k) => (
                    <div key={k} className="flex items-center gap-2">
                      <input
                        type={q.type === "MULTIPLE_CHOICE" ? "checkbox" : "radio"}
                        name={`new-q-${i}`}
                        aria-label="Верный вариант"
                        checked={o.correct}
                        className="accent-[hsl(var(--chart-3))]"
                        onChange={() => upd(i, { ...q, options: q.options.map((x, j) => q.type === "MULTIPLE_CHOICE" ? (j === k ? { ...x, correct: !x.correct } : x) : { ...x, correct: j === k }) })}
                      />
                      <Input aria-label={`Вариант ${k + 1}`} className="h-8 bg-card text-sm" value={o.text} onChange={(e) => upd(i, { ...q, options: q.options.map((x, j) => (j === k ? { ...x, text: e.target.value } : x)) })} />
                      {q.options.length > 2 && <Button type="button" size="icon" variant="ghost" className="h-7 w-7 shrink-0" aria-label="Удалить вариант" onClick={() => upd(i, { ...q, options: q.options.filter((_, j) => j !== k) })}><Trash2 className="h-3.5 w-3.5" /></Button>}
                    </div>
                  ))}
                  <button type="button" className="text-xs text-primary hover:underline" onClick={() => upd(i, { ...q, options: [...q.options, { text: "", correct: false }] })}>+ вариант</button>
                </div>
              </li>
            ))}
          </ol>
          <Button type="button" variant="outline" size="sm" onClick={() => setQs([...qs, blankQ()])} data-testid="button-add-question"><Plus className="mr-1 h-3.5 w-3.5" /> Вопрос</Button>
          <DialogFooter><Button type="submit" disabled={!valid || m.isPending} data-testid="button-save-quiz">{m.isPending ? "Сохранение…" : "Создать тест"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
