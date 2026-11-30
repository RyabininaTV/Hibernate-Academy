import { useGetCourse, useListCourses, getGetCourseQueryKey } from "@workspace/api-client-react";
import { Field, NativeSelect } from "@/lib/common";

/** Course → module/lesson cascading picker using real course details. */
export function CourseItemPicker({
  kind,
  courseId,
  setCourseId,
  itemId,
  setItemId,
  idPrefix,
}: {
  kind: "module" | "lesson";
  courseId: number;
  setCourseId: (n: number) => void;
  itemId: number;
  setItemId: (n: number) => void;
  idPrefix: string;
}) {
  const { data: courses = [], isLoading } = useListCourses();
  const { data: course, isFetching } = useGetCourse(courseId, {
    query: { enabled: !!courseId, queryKey: getGetCourseQueryKey(courseId) },
  });
  const modules = course?.modules ?? [];
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Курс" htmlFor={`${idPrefix}-course`}>
        <NativeSelect
          id={`${idPrefix}-course`}
          data-testid={`select-${idPrefix}-course`}
          value={courseId || ""}
          onChange={(e) => {
            setCourseId(Number(e.target.value));
            setItemId(0);
          }}
        >
          <option value="">{isLoading ? "Загрузка…" : "Выберите курс"}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </NativeSelect>
      </Field>
      <Field label={kind === "module" ? "Модуль" : "Урок"} htmlFor={`${idPrefix}-item`}>
        <NativeSelect
          id={`${idPrefix}-item`}
          data-testid={`select-${idPrefix}-item`}
          value={itemId || ""}
          disabled={!courseId || isFetching}
          onChange={(e) => setItemId(Number(e.target.value))}
        >
          <option value="">
            {!courseId ? "Сначала курс" : isFetching ? "Загрузка…" : kind === "module" ? "Выберите модуль" : "Выберите урок"}
          </option>
          {kind === "module"
            ? modules.map((m) => (
                <option key={m.id} value={m.id}>{m.orderIndex}. {m.title}</option>
              ))
            : modules.map((m) => (
                <optgroup key={m.id} label={`${m.orderIndex}. ${m.title}`}>
                  {m.lessons.map((l) => (
                    <option key={l.id} value={l.id}>{m.orderIndex}.{l.orderIndex} {l.title}</option>
                  ))}
                </optgroup>
              ))}
        </NativeSelect>
      </Field>
    </div>
  );
}
