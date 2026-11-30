import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useDeleteCourse, useListCategories, useListCourses, type Course } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CourseFormDialog } from "@/components/course-form";
import { PageHeader, ErrorState, EmptyState, Pill, fmtDate, NativeSelect, TeacherOnly, useMutationFeedback, plural } from "@/lib/common";
import { Skeleton } from "@/components/ui/skeleton";

export default function Courses() {
  const { data: courses = [], isLoading, error, refetch } = useListCourses();
  const { data: cats = [] } = useListCategories();
  const del = useDeleteCourse();
  const fb = useMutationFeedback();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState(0);
  const [editing, setEditing] = useState<Course | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Course | null>(null);

  const list = useMemo(
    () => courses.filter((c) => (!cat || c.categoryId === cat) && (c.title + c.description + c.tags.join(" ")).toLowerCase().includes(q.toLowerCase())),
    [courses, q, cat],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Каталог · @Entity Course"
        title="Курсы"
        sub="От маппинга сущностей до тонкой настройки кэша. Откройте курс, чтобы увидеть модули, уроки и записаться."
        actions={
          <TeacherOnly>
            <Button onClick={() => { setEditing(null); setFormOpen(true); }} data-testid="button-new-course">
              <Plus className="mr-1.5 h-4 w-4" /> Новый курс
            </Button>
          </TeacherOnly>
        }
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
          <Input aria-label="Поиск курсов" placeholder="Поиск по названию, описанию, тегам" value={q} onChange={(e) => setQ(e.target.value)} className="bg-card pl-8" data-testid="input-search-courses" />
        </div>
        <NativeSelect aria-label="Категория" value={cat || ""} onChange={(e) => setCat(Number(e.target.value))} className="sm:w-56" data-testid="select-filter-category">
          <option value="">Все категории</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </NativeSelect>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48 bg-muted" />)}</div>
      ) : !courses.length ? (
        <EmptyState mark="List<Course> courses = List.of();" title="Каталог пуст" text="Создайте первый курс: укажите преподавателя, категорию и дату старта." action={<TeacherOnly><Button onClick={() => { setEditing(null); setFormOpen(true); }}>Создать курс</Button></TeacherOnly>} />
      ) : !list.length ? (
        <EmptyState mark="WHERE … → 0 rows" title="Ничего не найдено" text="Попробуйте другой запрос или сбросьте фильтр категории." action={<Button variant="outline" onClick={() => { setQ(""); setCat(0); }}>Сбросить</Button>} />
      ) : (
        <div className="stagger grid gap-4 md:grid-cols-2">
          {list.map((c, i) => (
            <article key={c.id} className={`group relative flex flex-col rounded-md border border-border bg-card p-5 transition-shadow hover:shadow-md ${i === 0 && list.length > 2 ? "md:col-span-2" : ""}`} data-testid={`card-course-${c.id}`}>
              <div className="flex items-center justify-between gap-2">
                <Pill tone="ink">{c.categoryName}</Pill>
                <TeacherOnly>
                  <div className="flex gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                    <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Редактировать ${c.title}`} onClick={() => { setEditing(c); setFormOpen(true); }} data-testid={`button-edit-course-${c.id}`}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" aria-label={`Удалить ${c.title}`} onClick={() => setToDelete(c)} data-testid={`button-delete-course-${c.id}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TeacherOnly>
              </div>
              <Link href={`/courses/${c.id}`} className="mt-3 block" data-testid={`link-course-${c.id}`}>
                <h2 className="font-display text-xl font-semibold leading-snug decoration-[hsl(var(--chart-2))] decoration-2 underline-offset-4 group-hover:underline">{c.title}</h2>
                <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{c.description || "Без описания"}</p>
              </Link>
              {c.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">{c.tags.map((t) => <span key={t} className="font-mono text-[11px] text-muted-foreground">#{t}</span>)}</div>
              )}
              <div className="mt-auto grid grid-cols-4 gap-2 border-t border-border pt-3 mt-4 text-xs">
                <div><div className="font-mono text-base font-medium">{c.moduleCount}</div><div className="text-muted-foreground">{plural(c.moduleCount, "модуль", "модуля", "модулей")}</div></div>
                <div><div className="font-mono text-base font-medium">{c.lessonCount}</div><div className="text-muted-foreground">{plural(c.lessonCount, "урок", "урока", "уроков")}</div></div>
                <div><div className="font-mono text-base font-medium">{c.studentCount}</div><div className="text-muted-foreground">студ.</div></div>
                <div><div className="font-mono text-base font-medium">{c.duration} ч</div><div className="text-muted-foreground">с {fmtDate(c.startDate)}</div></div>
              </div>
              <div className="mt-2 text-xs text-muted-foreground">Ведёт: <span className="text-foreground">{c.teacherName}</span></div>
            </article>
          ))}
        </div>
      )}

      <CourseFormDialog open={formOpen} onOpenChange={setFormOpen} course={editing} />
      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить курс «{toDelete?.title}»?</AlertDialogTitle>
            <AlertDialogDescription>Вместе с курсом сервер удалит его модули, уроки и связанные записи. Действие необратимо.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-course"
              onClick={() => toDelete && del.mutate({ id: toDelete.id }, fb("Курс удалён", () => setToDelete(null)))}
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
