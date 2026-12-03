"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Board filters (api/ROUTES.md "Board filters"). They live in the URL, so a
// filtered board can be bookmarked or shared, and the page refetches on change.

const FIELDS = [
  { key: "from", label: "From", placeholder: "DEL", airport: true },
  { key: "to", label: "To", placeholder: "ORD", airport: true },
  { key: "via", label: "Via (layover)", placeholder: "FRA", airport: true },
  { key: "date", label: "Date", placeholder: "", airport: false },
  { key: "flight", label: "Flight number", placeholder: "LH761", airport: false },
  { key: "language", label: "Language", placeholder: "Hindi", airport: false },
] as const;

// Assistance-flag filters (needs board only). Checkboxes send "1"; the
// companion-gender select sends "female"/"male" (empty = any).
const FLAG_KEYS = ["wheelchair", "firstTimeFlyer", "companionGender"] as const;

type Key = (typeof FIELDS)[number]["key"] | (typeof FLAG_KEYS)[number];
const ALL_KEYS: Key[] = [...FIELDS.map((f) => f.key), ...FLAG_KEYS];

/** The current filters as an API query string ("" when none are set). */
export function useBoardQuery(): string {
  const params = useSearchParams();
  const q = new URLSearchParams();
  for (const k of ALL_KEYS) {
    const v = params.get(k)?.trim();
    if (v) q.set(k, v);
  }
  return q.toString();
}

/** `flags` shows the assistance-flag filters — needs board only (flight posts have none). */
export function BoardFilters({ flags = false }: { flags?: boolean }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const current = Object.fromEntries(ALL_KEYS.map((k) => [k, params.get(k) ?? ""])) as Record<Key, string>;
  const active = ALL_KEYS.filter((k) => current[k]).length;
  const [open, setOpen] = useState(active > 0);
  const [values, setValues] = useState(current);

  const set = (k: Key, v: string) => setValues((prev) => ({ ...prev, [k]: v }));

  const go = (v: Record<Key, string>) => {
    const q = new URLSearchParams();
    for (const f of FIELDS) {
      const x = v[f.key].trim();
      if (x) q.set(f.key, f.airport ? x.toUpperCase() : x);
    }
    for (const k of FLAG_KEYS) {
      const x = v[k].trim();
      if (x) q.set(k, x);
    }
    const s = q.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };

  const clear = () => {
    const empty = Object.fromEntries(ALL_KEYS.map((k) => [k, ""])) as Record<Key, string>;
    setValues(empty);
    go(empty);
  };

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <SlidersHorizontal /> Filters{active ? ` (${active})` : ""}
        </Button>
        {active > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={clear}>
            <X /> Clear
          </Button>
        )}
      </div>
      {open && (
        <form
          className="mt-3 rounded-xl border border-slate-200 bg-white p-4"
          onSubmit={(e) => {
            e.preventDefault();
            go(values);
          }}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {FIELDS.map((f) => (
              <label key={f.key} className="flex flex-col gap-1 text-xs font-medium text-slate-600">
                {f.label}
                <Input
                  type={f.key === "date" ? "date" : "text"}
                  value={values[f.key]}
                  placeholder={f.placeholder}
                  maxLength={f.airport ? 3 : 40}
                  className={f.airport ? "uppercase" : undefined}
                  onChange={(e) => set(f.key, e.target.value)}
                />
              </label>
            ))}
          </div>
          {flags && (
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-sm">
            <span className="text-xs font-medium text-slate-600">Assistance</span>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-[var(--accent)]"
                checked={values.wheelchair === "1"}
                onChange={(e) => set("wheelchair", e.target.checked ? "1" : "")}
              />
              Needs a wheelchair
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-[var(--accent)]"
                checked={values.firstTimeFlyer === "1"}
                onChange={(e) => set("firstTimeFlyer", e.target.checked ? "1" : "")}
              />
              First-time flyer
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              Companion preference
              <select
                value={values.companionGender}
                onChange={(e) => set("companionGender", e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm font-normal text-fg"
              >
                <option value="">Any</option>
                <option value="female">Female companion</option>
                <option value="male">Male companion</option>
              </select>
            </label>
          </div>
          )}
          <div className="mt-4 flex gap-2">
            <Button type="submit" size="sm">
              Apply
            </Button>
            {active > 0 && (
              <Button type="button" variant="ghost" size="sm" onClick={clear}>
                Clear all
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
