"use client";

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_CATEGORIES, type Category } from "@/lib/categories";
import type { Purchase } from "@/lib/upload";

type Row = Purchase & { id: string };

function makeRows(purchases: Purchase[]): Row[] {
  return purchases.map((purchase, index) => ({
    ...purchase,
    category: purchase.category ?? "Outros",
    id: `${purchase.raw}-${index}`,
  }));
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const normalized = value.trim();
    if (!normalized) continue;
    const k = normalized.toLocaleLowerCase("pt-BR");
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(normalized);
  }
  return out;
}

export function PurchaseList({ purchases }: { purchases: Purchase[] }) {
  const [rows, setRows] = useState<Row[]>(() => makeRows(purchases));
  const [filter, setFilter] = useState<Category | "Todas">("Todas");
  const [categories, setCategories] = useState<string[]>([...DEFAULT_CATEGORIES]);

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        const response = await fetch("/api/categories", { cache: "no-store" });
        const payload = (await response.json()) as { categories?: unknown };
        if (cancelled || !Array.isArray(payload.categories)) return;
        const next = unique(
          payload.categories.filter((item): item is string => typeof item === "string"),
        );
        if (next.length > 0) setCategories(next);
      } catch {
        // Keep defaults as fallback.
      }
    }

    loadCategories();
    return () => {
      cancelled = true;
    };
  }, []);

  const categoryOptions = useMemo(() => {
    const fromRows = rows.map((row) => row.category);
    return unique([...categories, ...fromRows]);
  }, [categories, rows]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const category of categoryOptions) map.set(category, 0);
    for (const row of rows) {
      map.set(row.category, (map.get(row.category) ?? 0) + 1);
    }
    return map;
  }, [rows, categoryOptions]);

  const visibleRows = useMemo(
    () => (filter === "Todas" ? rows : rows.filter((r) => r.category === filter)),
    [rows, filter],
  );

  function updateCategory(id: string, category: Category) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, category } : row)),
    );
  }

  return (
    <div className="border-t border-line pt-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold tracking-[-0.01em] text-ink">
            Compras
          </h3>
          <p className="mt-1 text-[11px] text-muted">
            Categoria sugerida automaticamente. Você pode ajustar.
          </p>
        </div>
        <div className="text-[11px] text-muted">
          {visibleRows.length} de {rows.length}
        </div>
      </div>

      {rows.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilter("Todas")}
            className={[
              "rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors",
              filter === "Todas"
                ? "border-forest bg-forest text-cream"
                : "border-line bg-white text-muted hover:border-forest/25 hover:text-ink",
            ].join(" ")}
          >
            Todas <span className="opacity-75">{rows.length}</span>
          </button>
          {categoryOptions
            .filter((category) => (counts.get(category) ?? 0) > 0)
            .map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setFilter((f) => (f === category ? "Todas" : category))}
                className={[
                  "rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors",
                  filter === category
                    ? "border-forest bg-forest text-cream"
                    : "border-line bg-white text-muted hover:border-forest/25 hover:text-ink",
                ].join(" ")}
              >
                {category} <span className="opacity-75">{counts.get(category) ?? 0}</span>
              </button>
            ))}
        </div>
      )}

      {rows.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-line bg-cream/50 px-4 py-6 text-center text-xs text-muted">
          Nenhuma compra encontrada neste PDF.
        </p>
      ) : (
        <div className="mt-3 overflow-hidden rounded-xl border border-line bg-white">
          <div className="overflow-x-auto">
            <div className="min-w-[42rem]">
              <div className="grid grid-cols-[minmax(0,1fr)_11rem_6.5rem] gap-3 border-b border-line bg-cream/60 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                <span>Compra</span>
                <span>Categoria</span>
                <span className="text-right">Valor</span>
              </div>

              <ul className="max-h-[28rem] divide-y divide-line/80 overflow-y-auto">
                {visibleRows.map((purchase) => (
                  <li
                    key={purchase.id}
                    className="grid grid-cols-[minmax(0,1fr)_11rem_6.5rem] items-start gap-3 px-3.5 py-3"
                  >
                    <div className="min-w-0 text-[12.5px] leading-relaxed">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-medium text-ink">{purchase.date}</span>
                        <span className="text-muted">•••• {purchase.card}</span>
                      </div>
                      <p className="mt-0.5 break-words text-ink">
                        {purchase.description}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <label className="sr-only" htmlFor={`category-${purchase.id}`}>
                        Categoria de {purchase.description}
                      </label>
                      <select
                        id={`category-${purchase.id}`}
                        value={purchase.category}
                        onChange={(e) =>
                          updateCategory(purchase.id, e.target.value as Category)
                        }
                        className="w-full cursor-pointer rounded-lg border border-line bg-white px-2.5 py-2 text-[12px] font-medium text-ink shadow-sm outline-none transition-colors hover:border-forest/30 focus:border-forest/50 focus:ring-2 focus:ring-forest/10"
                        aria-label={`Categoria de ${purchase.description}`}
                      >
                        {categoryOptions.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </div>

                    <span className="whitespace-nowrap pt-2 text-right text-[12.5px] font-semibold tabular-nums text-forest">
                      {purchase.amount}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
