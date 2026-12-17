"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Tags,
} from "lucide-react";
import { BANKS, type BankId } from "@/lib/banks";
import { MAX_FILE_SIZE, formatBytes, isAcceptedFile } from "@/lib/files";
import type { UploadResult } from "@/lib/upload";
import { Dropzone } from "./dropzone";
import { PurchaseList } from "./purchase-list";

type Status = "idle" | "uploading" | "success";

function successLabel(result: UploadResult) {
  if (!result.purchases) return "Arquivo enviado";

  const count = result.purchases.length;
  if (count === 0) return "Nenhuma compra encontrada";
  return `${count} ${count === 1 ? "compra encontrada" : "compras encontradas"}`;
}

export function ImportFlow() {
  const [bankId, setBankId] = useState<BankId | null>("nubank");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<UploadResult | null>(null);

  function selectBank(id: BankId) {
    if (id === bankId) return;

    setBankId(id);
    setFile(null);
    setError(null);
    setResult(null);
    setStatus("idle");
  }

  function selectFile(candidate: File) {
    setError(null);

    if (!isAcceptedFile(candidate.name)) {
      setError(
        "Formato não suportado. Envie um arquivo PDF, .xlsx, .xls ou .csv.",
      );
      return;
    }
    if (candidate.size === 0) {
      setError("Esse arquivo está vazio. Escolha outro, por favor.");
      return;
    }
    if (candidate.size > MAX_FILE_SIZE) {
      setError(
        `O arquivo tem ${formatBytes(candidate.size)}. O limite é ${formatBytes(MAX_FILE_SIZE)}.`,
      );
      return;
    }

    setFile(candidate);
    setResult(null);
    setStatus("idle");
  }

  async function handleSubmit() {
    if (!bankId || !file || status === "uploading") return;

    setStatus("uploading");
    setError(null);

    try {
      const body = new FormData();
      body.append("bank", bankId);
      body.append("file", file);

      const response = await fetch("/api/upload", { method: "POST", body });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          payload?.error ?? "Não foi possível enviar o arquivo. Tente de novo.",
        );
      }

      setResult(payload as UploadResult);
      setStatus("success");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível enviar o arquivo. Tente de novo.",
      );
      setStatus("idle");
    }
  }

  function clearFile() {
    setFile(null);
    setError(null);
    setResult(null);
    setStatus("idle");
  }

  return (
    <div className="w-[90%] rounded-[26px] border border-line bg-paper p-5 shadow-[0_1px_2px_rgba(18,33,27,0.04),0_24px_60px_-28px_rgba(18,33,27,0.22)] sm:p-8">
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Importação
            </p>
          </div>
          <Link
            href="/categorias"
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-forest/25 hover:bg-cream"
          >
            <Tags className="size-3.5" />
            Categorias
          </Link>
        </div>

        <section aria-labelledby="step-bank">
          <h1
            id="step-bank"
            className="text-base font-semibold tracking-[-0.01em] text-ink"
          >
            Escolha o banco
          </h1>

          <div
            role="group"
            aria-labelledby="step-bank"
            className="mt-4 grid grid-cols-2 gap-2.5"
          >
            {BANKS.map((bank) => {
              const selected = bank.id === bankId;

              return (
                <button
                  key={bank.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectBank(bank.id)}
                  className={[
                    "group relative flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all duration-200",
                    selected
                      ? "border-forest bg-forest-soft/70 shadow-[inset_0_0_0_1px_var(--color-forest)]"
                      : "border-line bg-white hover:border-forest/25 hover:bg-paper hover:shadow-sm",
                  ].join(" ")}
                >
                  <span
                    aria-hidden
                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-[10px] shadow-sm sm:size-10 sm:rounded-[10px] ${bank.tile} ${bank.markClass}`}
                  >
                    {bank.mark}
                  </span>
                  <span
                    className={[
                      "min-w-0 flex-1 truncate text-[12.5px] font-medium sm:text-[13px]",
                      selected ? "pr-4 text-forest" : "text-ink",
                    ].join(" ")}
                  >
                    {bank.name}
                  </span>
                  {selected && (
                    <span className="absolute right-2 top-2 flex size-4 items-center justify-center rounded-full bg-forest text-cream">
                      <Check className="size-2.5" strokeWidth={3.5} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <div className="h-px bg-line" />

        <section aria-labelledby="step-file">
          <h2
            id="step-file"
            className="text-base font-semibold tracking-[-0.01em] text-ink"
          >
            Envie o arquivo
          </h2>

          <div className="mt-4">
            <Dropzone
              file={file}
              disabled={!bankId}
              onFileSelected={selectFile}
              onClear={clearFile}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="animate-fade-up mt-3 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-relaxed text-red-800"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {file && status !== "success" && (
            <div className="animate-fade-up mt-4">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={status === "uploading" || !bankId}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3.5 text-sm font-semibold text-cream transition-all hover:bg-forest-mid hover:shadow-lg hover:shadow-forest/20 active:scale-[0.995] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {status === "uploading" ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Enviando arquivo...
                  </>
                ) : (
                  <>
                    Enviar arquivo
                    <ArrowRight className="size-4" />
                  </>
                )}
              </button>
            </div>
          )}

          {status === "success" && result && (
            <div className="animate-fade-up mt-4 flex items-center justify-between gap-3 rounded-xl border border-forest/15 bg-forest-soft px-3.5 py-3">
              <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-forest">
                <CheckCircle2 className="size-4 shrink-0" />
                <span className="truncate">{successLabel(result)}</span>
              </span>
              <button
                type="button"
                onClick={clearFile}
                className="shrink-0 text-xs font-semibold text-forest underline-offset-2 hover:underline"
              >
                Enviar outro
              </button>
            </div>
          )}

          {status === "success" && result?.purchases && (
            <div className="animate-fade-up mt-5">
              <PurchaseList key={result.id} purchases={result.purchases} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
