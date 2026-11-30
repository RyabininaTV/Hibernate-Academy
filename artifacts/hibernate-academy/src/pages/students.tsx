import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, UserMinus, UserPlus } from "lucide-react";
import {
  useCreateUser, useDeleteUser, useEnrollStudent, useListCourses, useListEnrollments, useListUsers, useUnenrollStudent, useUpdateUser,
  type User, type UserInputRole,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, ErrorState, EmptyState, RowsSkeleton, Field, Pill, NativeSelect, fmtDate, initials, roleLabel, useMutationFeedback } from "@/lib/common";

export default function Students() {
  const users = useListUsers();
  const enrolls = useListEnrollments();
  const del = useDeleteUser();
  const unenroll = useUnenrollStudent();
  const fb = useMutationFeedback();
  const [role, setRole] = useState("");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<User | null>(null);
  const [userOpen, setUserOpen] = useState(false);
  const [toDelete, setToDelete] = useState<User | null>(null);
  const [enrollOpen, setEnrollOpen] = useState(false);

  const list = useMemo(() => (users.data ?? []).filter((u) => (!role || u.role === role) && (u.name + u.email).toLowerCase().includes(q.toLowerCase())), [users.data, role, q]);
  const countBy = (sid: number) => (enrolls.data ?? []).filter((e) => e.studentId === sid).length;

  return (
    <div className="space-y-6">
      <PageHeader kicker="Участники · @ManyToMany" title="Люди и записи" sub="Студенты, преподаватели и их записи на курсы." />
      <Tabs defaultValue="users">
        <TabsList className="bg-secondary">
          <TabsTrigger value="users" data-testid="tab-users">Пользователи · {users.data?.length ?? 0}</TabsTrigger>
          <TabsTrigger value="enrollments" data-testid="tab-enrollments">Записи · {enrolls.data?.length ?? 0}</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-4 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input aria-label="Поиск" placeholder="Имя или email" value={q} onChange={(e) => setQ(e.target.value)} className="bg-card sm:max-w-xs" data-testid="input-search-users" />
            <NativeSelect aria-label="Роль" value={role} onChange={(e) => setRole(e.target.value)} className="sm:w-48" data-testid="select-filter-role">
              <option value="">Все роли</option>
              {Object.entries(roleLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </NativeSelect>
            <Button className="sm:ml-auto" onClick={() => { setEditing(null); setUserOpen(true); }} data-testid="button-new-user"><Plus className="mr-1.5 h-4 w-4" /> Пользователь</Button>
          </div>
          {users.error ? <ErrorState error={users.error} onRetry={() => users.refetch()} /> : users.isLoading ? <RowsSkeleton /> : !list.length ? (
            <EmptyState mark="users → []" title={users.data?.length ? "Никого не найдено" : "Пользователей нет"} text="Добавьте студентов и преподавателей — их можно выбрать в демо-переключателе слева." />
          ) : (
            <ul className="stagger divide-y divide-border rounded-md border border-border bg-card">
              {list.map((u) => (
                <li key={u.id} className="group flex items-center gap-3 px-4 py-2.5" data-testid={`row-user-${u.id}`}>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-secondary font-mono text-xs">{initials(u.name)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{u.name}</div>
                    <div className="truncate font-mono text-[11px] text-muted-foreground">{u.email}</div>
                  </div>
                  {u.role === "STUDENT" && <span className="hidden text-xs text-muted-foreground sm:inline">{countBy(u.id)} курс.</span>}
                  <Pill tone={u.role === "TEACHER" ? "ink" : u.role === "ADMIN" ? "ochre" : "muted"}>{roleLabel[u.role]}</Pill>
                  <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`Редактировать ${u.name}`} onClick={() => { setEditing(u); setUserOpen(true); }} data-testid={`button-edit-user-${u.id}`}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" aria-label={`Удалить ${u.name}`} onClick={() => setToDelete(u)} data-testid={`button-delete-user-${u.id}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="enrollments" className="mt-4 space-y-3">
          <div className="flex justify-end"><Button onClick={() => setEnrollOpen(true)} data-testid="button-new-enrollment"><UserPlus className="mr-1.5 h-4 w-4" /> Записать на курс</Button></div>
          {enrolls.error ? <ErrorState error={enrolls.error} onRetry={() => enrolls.refetch()} /> : enrolls.isLoading ? <RowsSkeleton /> : !enrolls.data?.length ? (
            <EmptyState mark="enrollments → []" title="Записей нет" text="Запишите студента на курс здесь или со страницы курса." />
          ) : (
            <div className="overflow-x-auto rounded-md border border-border bg-card">
              <table className="w-full text-sm">
                <thead className="border-b border-border text-left text-xs text-muted-foreground"><tr><th className="px-4 py-2 font-medium">Студент</th><th className="px-4 py-2 font-medium">Курс</th><th className="px-4 py-2 font-medium">Дата</th><th className="px-4 py-2 font-medium">Статус</th><th className="px-4 py-2"><span className="sr-only">Действия</span></th></tr></thead>
                <tbody className="divide-y divide-border">
                  {enrolls.data.map((e) => (
                    <tr key={e.id} data-testid={`row-enrollment-${e.id}`}>
                      <td className="px-4 py-2.5">{e.studentName}</td>
                      <td className="px-4 py-2.5">{e.courseTitle}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{fmtDate(e.enrollDate)}</td>
                      <td className="px-4 py-2.5"><Pill>{e.status}</Pill></td>
                      <td className="px-4 py-2.5 text-right"><Button size="sm" variant="ghost" className="h-7 text-destructive" disabled={unenroll.isPending} onClick={() => unenroll.mutate({ id: e.id }, fb("Запись удалена"))} data-testid={`button-unenroll-${e.id}`}><UserMinus className="mr-1 h-3.5 w-3.5" /> Отчислить</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <UserDialog open={userOpen} onOpenChange={setUserOpen} user={editing} />
      <EnrollDialog open={enrollOpen} onOpenChange={setEnrollOpen} />
      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Удалить {toDelete?.name}?</AlertDialogTitle><AlertDialogDescription>Сервер может отклонить удаление, если у пользователя есть курсы или сдачи.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" data-testid="button-confirm-delete-user" onClick={() => toDelete && del.mutate({ id: toDelete.id }, fb("Пользователь удалён", () => setToDelete(null)))}>Удалить</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function UserDialog({ open, onOpenChange, user }: { open: boolean; onOpenChange: (o: boolean) => void; user: User | null }) {
  const c = useCreateUser();
  const u = useUpdateUser();
  const fb = useMutationFeedback();
  const [f, setF] = useState<{ name: string; email: string; role: UserInputRole }>({ name: "", email: "", role: "STUDENT" });
  useEffect(() => { if (open) setF(user ? { name: user.name, email: user.email, role: user.role } : { name: "", email: "", role: "STUDENT" }); }, [open, user]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (user) u.mutate({ id: user.id, data: f }, fb("Сохранено", () => onOpenChange(false)));
    else c.mutate({ data: f }, fb("Пользователь добавлен", () => onOpenChange(false)));
  };
  const pending = c.isPending || u.isPending;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-display text-2xl">{user ? "Редактировать" : "Новый пользователь"}</DialogTitle><DialogDescription>Роль определяет доступные действия в демо-режиме.</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Имя" htmlFor="u-name"><Input id="u-name" maxLength={120} data-testid="input-user-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Мирон Калашников" /></Field>
          <Field label="Email" htmlFor="u-email"><Input id="u-email" type="email" data-testid="input-user-email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Роль" htmlFor="u-role">
            <NativeSelect id="u-role" data-testid="select-user-role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as UserInputRole })}>
              {Object.entries(roleLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </NativeSelect>
          </Field>
          <DialogFooter><Button type="submit" disabled={!f.name.trim() || !f.email.trim() || pending} data-testid="button-save-user">{pending ? "Сохранение…" : "Сохранить"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EnrollDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: users = [] } = useListUsers();
  const { data: courses = [] } = useListCourses();
  const m = useEnrollStudent();
  const fb = useMutationFeedback();
  const [studentId, setStudentId] = useState(0);
  const [courseId, setCourseId] = useState(0);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-display text-2xl">Запись на курс</DialogTitle><DialogDescription>Выберите студента и курс.</DialogDescription></DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); m.mutate({ data: { studentId, courseId } }, fb("Студент записан", () => onOpenChange(false))); }} className="space-y-4">
          <Field label="Студент" htmlFor="e-st"><NativeSelect id="e-st" data-testid="select-enroll-student" value={studentId || ""} onChange={(e) => setStudentId(Number(e.target.value))}><option value="">Выберите</option>{users.filter((u) => u.role === "STUDENT").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</NativeSelect></Field>
          <Field label="Курс" htmlFor="e-co"><NativeSelect id="e-co" data-testid="select-enroll-course" value={courseId || ""} onChange={(e) => setCourseId(Number(e.target.value))}><option value="">Выберите</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</NativeSelect></Field>
          <DialogFooter><Button type="submit" disabled={!studentId || !courseId || m.isPending} data-testid="button-save-enrollment">{m.isPending ? "Запись…" : "Записать"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
