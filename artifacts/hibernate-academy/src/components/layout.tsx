import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { BookOpen, CalendarDays, ClipboardList, LayoutGrid, ListChecks, Menu, Users, X } from "lucide-react";
import { useIdentity, roleLabel, initials, NativeSelect } from "@/lib/common";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/", label: "Обзор", icon: LayoutGrid, n: "01" },
  { href: "/courses", label: "Курсы", icon: BookOpen, n: "02" },
  { href: "/assignments", label: "Задания", icon: ClipboardList, n: "03" },
  { href: "/quizzes", label: "Тесты", icon: ListChecks, n: "04" },
  { href: "/students", label: "Люди и записи", icon: Users, n: "05" },
  { href: "/schedule", label: "Расписание", icon: CalendarDays, n: "06" },
];

function IdentitySwitcher() {
  const { me, users, setMeId } = useIdentity();
  const selectable = users.filter((u) => u.role === "STUDENT" || u.role === "TEACHER" || u.role === "ADMIN");
  return (
    <div className="rounded-md border border-sidebar-border bg-sidebar-accent/60 p-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-sidebar-primary">Демо-режим</span>
        <span className="font-mono text-[10px] text-sidebar-foreground/50">без входа</span>
      </div>
      <div className="mt-2.5 flex items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-sidebar-primary font-mono text-xs font-semibold text-sidebar-primary-foreground">
          {me ? initials(me.name) : "—"}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-sidebar-accent-foreground" data-testid="text-current-user">{me?.name ?? "Нет пользователей"}</div>
          <div className="text-[11px] text-sidebar-foreground/60">{me ? roleLabel[me.role] : "Создайте пользователя"}</div>
        </div>
      </div>
      <label htmlFor="identity" className="sr-only">Действовать от имени пользователя</label>
      <NativeSelect
        id="identity"
        data-testid="select-identity"
        value={me?.id ?? ""}
        onChange={(e) => setMeId(Number(e.target.value) || null)}
        disabled={!selectable.length}
        className="mt-2.5 h-8 border-sidebar-border bg-sidebar text-xs text-sidebar-foreground"
      >
        {selectable.map((u) => (
          <option key={u.id} value={u.id}>{u.name} · {roleLabel[u.role]}</option>
        ))}
      </NativeSelect>
    </div>
  );
}

function NavList({ onNav }: { onNav?: () => void }) {
  const [loc] = useLocation();
  return (
    <nav className="space-y-0.5" aria-label="Основная навигация">
      {nav.map((i) => {
        const active = i.href === "/" ? loc === "/" : loc.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            onClick={onNav}
            data-testid={`link-nav-${i.href.replace("/", "") || "home"}`}
            className={cn(
              "group relative flex items-center gap-3 rounded-sm px-3 py-2 text-sm transition-colors",
              active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
            )}
          >
            <span className={cn("absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-sidebar-primary transition-transform origin-center", active ? "scale-y-100" : "scale-y-0")} />
            <span className="font-mono text-[10px] text-sidebar-foreground/40">{i.n}</span>
            <i.icon className="h-4 w-4" aria-hidden />
            <span>{i.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/" className="block" data-testid="link-brand">
      <div className="font-display text-xl font-semibold leading-none text-sidebar-accent-foreground">Hibernate</div>
      <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.3em] text-sidebar-primary">Academy · ORM</div>
    </Link>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-[100dvh] md:flex">
      <aside className="sticky top-0 hidden h-[100dvh] w-64 shrink-0 flex-col justify-between bg-sidebar p-5 md:flex">
        <div className="space-y-8">
          <Brand />
          <NavList />
        </div>
        <div className="space-y-3">
          <IdentitySwitcher />
          <div className="font-mono text-[10px] leading-relaxed text-sidebar-foreground/40">@Entity · @OneToMany · Session</div>
        </div>
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between bg-sidebar px-4 py-3 md:hidden">
        <Brand />
        <button aria-label={open ? "Закрыть меню" : "Открыть меню"} onClick={() => setOpen(!open)} className="rounded-sm p-2 text-sidebar-foreground" data-testid="button-mobile-menu">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <div className="fixed inset-x-0 top-[52px] z-30 space-y-4 bg-sidebar p-4 shadow-xl md:hidden">
          <NavList onNav={() => setOpen(false)} />
          <IdentitySwitcher />
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
