import { useEffect, useState, type FormEvent } from "react";
import {
  useCreateCategory,
  useCreateCourse,
  useListCategories,
  useListTags,
  useListUsers,
  useUpdateCourse,
  type Course,
} from "@workspace/api-client-react";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, NativeSelect, useIdentity, useMutationFeedback } from "@/lib/common";
import { cn } from "@/lib/utils";

const empty = { title: "", description: "", teacherId: 0, categoryId: 0, duration: "24", startDate: "", tagIds: [] as number[] };

export function CourseFormDialog({ open, onOpenChange, course }: { open: boolean; onOpenChange: (o: boolean) => void; course?: Course | null }) {
  const { data: users = [] } = useListUsers();
  const { data: cats = [] } = useListCategories();
  const { data: tags = [] } = useListTags();
  const { me } = useIdentity();
  const create = useCreateCourse();
  const update = useUpdateCourse();
  const createCat = useCreateCategory();
  const fb = useMutationFeedback();
  const [f, setF] = useState(empty);
  const [newCat, setNewCat] = useState("");
  const teachers = users.filter((u) => u.role === "TEACHER" || u.role === "ADMIN");

  useEffect(() => {
    if (!open) return;
    if (course)
      setF({
        title: course.title,
        description: course.description,
        teacherId: course.teacherId,
        categoryId: course.categoryId,
        duration: String(course.duration),
        startDate: course.startDate?.slice(0, 10) ?? "",
        tagIds: course.tagIds ?? [],
      });
    else setF({ ...empty, teacherId: me && me.role !== "STUDENT" ? me.id : 0 });
    setNewCat("");
  }, [open, course, me]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const data = { ...f, duration: Number(f.duration) };
    if (course) update.mutate({ id: course.id, data }, fb("Курс обновлён", () => onOpenChange(false)));
    else create.mutate({ data }, fb("Курс создан", () => onOpenChange(false)));
  };
  const pending = create.isPending || update.isPending;
  const valid = f.title.trim() && f.teacherId && f.categoryId && Number(f.duration) >= 1 && f.startDate;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{course ? "Редактировать курс" : "Новый курс"}</DialogTitle>
          <DialogDescription>Модули и уроки добавляются на странице курса после сохранения.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Название" htmlFor="c-title">
            <Input id="c-title" data-testid="input-course-title" value={f.title} maxLength={200} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ленивая загрузка и N+1 в Hibernate 6" required />
          </Field>
          <Field label="Описание" htmlFor="c-desc">
            <Textarea id="c-desc" data-testid="input-course-description" rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Преподаватель" htmlFor="c-teacher">
              <NativeSelect id="c-teacher" data-testid="select-course-teacher" value={f.teacherId || ""} onChange={(e) => setF({ ...f, teacherId: Number(e.target.value) })}>
                <option value="">{teachers.length ? "Выберите" : "Нет преподавателей"}</option>
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </NativeSelect>
            </Field>
            <Field label="Категория" htmlFor="c-cat">
              <NativeSelect id="c-cat" data-testid="select-course-category" value={f.categoryId || ""} onChange={(e) => setF({ ...f, categoryId: Number(e.target.value) })}>
                <option value="">Выберите</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </NativeSelect>
            </Field>
          </div>
          <div className="flex gap-2">
            <Input aria-label="Новая категория" data-testid="input-new-category" value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="Новая категория, напр. «Кэш второго уровня»" className="h-8 text-xs" />
            <Button
              type="button"
              size="sm"
              variant="outline"
              data-testid="button-add-category"
              disabled={!newCat.trim() || createCat.isPending}
              onClick={() =>
                createCat.mutate({ data: { name: newCat.trim() } }, {
                  ...fb("Категория добавлена"),
                  onSuccess: (c) => { fb("Категория добавлена").onSuccess(); setF((p) => ({ ...p, categoryId: c.id })); setNewCat(""); },
                })
              }
            >
              <Plus className="mr-1 h-3.5 w-3.5" /> Категория
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Длительность, ч" htmlFor="c-dur">
              <Input id="c-dur" type="number" min={1} data-testid="input-course-duration" value={f.duration} onChange={(e) => setF({ ...f, duration: e.target.value })} />
            </Field>
            <Field label="Дата старта" htmlFor="c-start">
              <Input id="c-start" type="date" data-testid="input-course-start" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} />
            </Field>
          </div>
          {tags.length > 0 && (
            <Field label="Теги">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Теги курса">
                {tags.map((t) => {
                  const on = f.tagIds.includes(t.id);
                  return (
                    <button
                      type="button"
                      key={t.id}
                      aria-pressed={on}
                      data-testid={`toggle-tag-${t.id}`}
                      onClick={() => setF({ ...f, tagIds: on ? f.tagIds.filter((x) => x !== t.id) : [...f.tagIds, t.id] })}
                      className={cn("rounded-sm border px-2 py-1 font-mono text-[11px] transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:bg-secondary")}
                    >
                      #{t.name}
                    </button>
                  );
                })}
              </div>
            </Field>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
            <Button type="submit" disabled={!valid || pending} data-testid="button-save-course">{pending ? "Сохранение…" : course ? "Сохранить" : "Создать курс"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
