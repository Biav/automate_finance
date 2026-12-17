"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Tag } from "lucide-react";

type Props = {
  initialCategories: string[];
};

export function CategoryManager({ initialCategories }: Props) {
  const [categories, setCategories] = useState<string[]>(initialCategories);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || saving) return;

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { categories?: string[]; created?: boolean; category?: string; error?: string }
        | null;

      if (!response.ok || !payload?.categories) {
        throw new Error(payload?.error ?? "Não foi possível salvar a categoria.");
      }

      setCategories(payload.categories);
      setName("");
      setNotice(
        payload.created
          ? `Categoria "${payload.category ?? trimmed}" criada.`
          : `A categoria "${payload.category ?? trimmed}" já existe.`,
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Não foi possível salvar a categoria.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-[90%] max-w-5xl rounded-[26px] border border-line bg-paper p-5 shadow-[0_1px_2px_rgba(18,33,27,0.04),0_24px_60px_-28px_rgba(18,33,27,0.22)] sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Configurações
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-3xl">
            Categorias
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Veja as categorias disponíveis e cadastre novas. As categorias padrão
            já vêm prontas e a lista completa fica salva em arquivo para uso no app.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-forest/25 hover:bg-cream"
        >
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-ink">Categorias existentes</h2>
            <span className="rounded-full bg-forest-soft px-2.5 py-1 text-[11px] font-semibold text-forest">
              {categories.length}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((category) => (
              <span
                key={category}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-cream/50 px-3 py-1.5 text-[12px] font-medium text-ink"
              >
                <Tag className="size-3.5 text-muted" />
                {category}
              </span>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-cream/40 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-ink">Nova categoria</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Ex.: Assinaturas, Farmácia, Pet, Viagem.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label htmlFor="category-name" className="mb-1.5 block text-xs font-medium text-ink">
                Nome da categoria
              </label>
              <input
                id="category-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                placeholder="Digite o nome"
                className="w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-forest/40 focus:ring-2 focus:ring-forest/10"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {error}
              </p>
            )}
            {notice && !error && (
              <p className="rounded-lg border border-forest/15 bg-forest-soft px-3 py-2 text-xs text-forest">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-cream transition-all hover:bg-forest-mid disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="size-4" />
              {saving ? "Salvando..." : "Cadastrar categoria"}
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-line bg-white px-3.5 py-3 text-[11px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">Persistência:</span> arquivo local
            <code className="mx-1 rounded bg-cream px-1 py-0.5 text-[10px] text-ink">
              storage/categories.json
            </code>
            (fonte da lista, já inclui as padrão). Para multiusuário/produção, o ideal
            é migrar para banco (SQLite/Postgres).
          </div>
        </section>
      </div>
    </div>
  );
}
