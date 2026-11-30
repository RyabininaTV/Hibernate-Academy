import { createContext, useContext, useEffect, useState, type ReactNode, type SelectHTMLAttributes } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useListUsers, type User } from "@workspace/api-client-react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export function errMsg(e: unknown): string {
  if (!e) return "Неизвестная ошибка";
  const d = (e as { data?: { message?: string; errors?: unknown } }).data;
  if (d && typeof d === "object") {
    const parts: string[] = [];
    if (d.message) parts.push(d.message);
    if (d.errors && typeof d.errors === "object") {
      const errs = Array.isArray(d.errors)
        ? d.errors.map(String)
        : Object.entries(d.errors as Record<string, unknown>).map(([k, v]) => `${k}: ${String(v)}`);
      if (errs.length) parts.push(errs.join("; "));
    }
    if (parts.length) return parts.join(" — ");
  }
  return e instanceof Error ? e.message : String(e);
}

/** Returns callbacks that invalidate everything and toast. */
export function useMutationFeedback() {
  const qc = useQueryClient();
  const { toast } = useToast();
  return (success: string, after?: () => void) => ({
    onSuccess: () => {
      qc.invalidateQueries();
      toast({ title: success });
      after?.();
    },
    onError: (e: unknown) => {
      toast({ title: "Сервер отклонил запрос", description: errMsg(e), variant: "destructive" });
    },
  });
}

export const roleLabel: Record<string, string> = { STUDENT: "Студент", TEACHER: "Преподаватель", ADMIN: "Администратор" };

export function fmtDate(s?: string | null) {
  if (!s) return "—";
  const d = new Date(s.length === 10 ? s + "T00:00:00" : s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });
}
export function fmtDateTime(s?: string | null) {
  if (!s) return "—";
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
export function fmtTime(s: string) {
  const d = new Date(s);
  return isNaN(d.getTime()) ? s : d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}
export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

/* ---------- Demo identity ---------- */
type Identity = { me: User | null; users: User[]; setMeId: (id: number | null) => void; isTeacher: boolean; isStudent: boolean };
const IdCtx = createContext<Identity>({ me: null, users: [], setMeId: () => {}, isTeacher: false, isStudent: false });

export function IdentityProvider({ children }: { children: ReactNode }) {
  const { data: users = [] } = useListUsers();
  const [meId, setMeIdState] = useState<number | null>(() => {
    const v = Number(localStorage.getItem("ha-demo-user"));
    return v || null;
  });
  const setMeId = (id: number | null) => {
    setMeIdState(id);
    if (id) localStorage.setItem("ha-demo-user", String(id));
    else localStorage.removeItem("ha-demo-user");
  };
  const me = users.find((u) => u.id === meId) ?? null;
  useEffect(() => {
    if (users.length && !me) {
      const first = users.find((u) => u.role === "TEACHER") ?? users[0];
      setMeIdState(first.id);
    }
  }, [users, me]);
  const isTeacher = me?.role === "TEACHER" || me?.role === "ADMIN";
  return (
    <IdCtx.Provider value={{ me, users, setMeId, isTeacher, isStudent: me?.role === "STUDENT" }}>{children}</IdCtx.Provider>
  );
}
export const useIdentity = () => useContext(IdCtx);

/* ---------- UI primitives ---------- */
export function PageHeader({ kicker, title, sub, actions }: { kicker: string; title: string; sub?: string; actions?: ReactNode }) {
  return (
    <header className="rise flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
      <div>
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[hsl(var(--chart-2))]">{kicker}</div>
        <h1 className="font-display mt-1 text-3xl font-semibold md:text-4xl" data-testid="text-page-title">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="rise flex items-start gap-4 rounded-md border border-destructive/30 bg-destructive/5 p-5">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="font-medium">Не удалось загрузить данные</div>
        <p className="mt-1 break-words font-mono text-xs text-muted-foreground" data-testid="text-error">{errMsg(error)}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} data-testid="button-retry">
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Повторить
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ mark, title, text, action, className }: { mark: string; title: string; text: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("rise flex flex-col items-center rounded-md border border-dashed border-input bg-card/60 px-6 py-12 text-center", className)}>
      <div className="font-mono text-xs text-muted-foreground">{mark}</div>
      <div className="font-display mt-3 text-xl font-semibold">{title}</div>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function RowsSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)} aria-busy="true" aria-label="Загрузка">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full bg-muted" />
      ))}
    </div>
  );
}

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function NativeSelect({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...p}
      className={cn(
        "h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        className,
      )}
    />
  );
}

export function Pill({ children, tone = "muted", className }: { children: ReactNode; tone?: "muted" | "ochre" | "ink" | "green" | "red"; className?: string }) {
  const t = {
    muted: "bg-muted text-muted-foreground",
    ochre: "bg-accent text-accent-foreground",
    ink: "bg-primary/10 text-primary",
    green: "bg-[hsl(var(--chart-3)/0.12)] text-[hsl(var(--chart-3))]",
    red: "bg-destructive/10 text-destructive",
  }[tone];
  return <span className={cn("inline-flex items-center rounded-sm px-1.5 py-0.5 font-mono text-[11px] font-medium", t, className)}>{children}</span>;
}

export function TeacherOnly({ children }: { children: ReactNode }) {
  const { isTeacher } = useIdentity();
  return isTeacher ? <>{children}</> : null;
}
