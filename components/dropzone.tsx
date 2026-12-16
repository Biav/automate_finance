"use client";

import { useRef, useState } from "react";
import { FileSpreadsheet, UploadCloud, X } from "lucide-react";
import { ACCEPT_ATTRIBUTE, formatBytes } from "@/lib/files";

type DropzoneProps = {
  file: File | null;
  disabled?: boolean;
  onFileSelected: (file: File) => void;
  onClear: () => void;
};

export function Dropzone({
  file,
  disabled = false,
  onFileSelected,
  onClear,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) onFileSelected(dropped);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={(event) => {
        event.preventDefault();
        setDragging(false);
      }}
      onDrop={handleDrop}
      className={[
        "rounded-2xl border border-dashed p-1.5 transition-colors duration-200",
        disabled
          ? "border-line bg-cream/40"
          : dragging
            ? "border-forest-mid bg-forest-soft/70"
            : "border-line bg-cream/50 hover:border-forest/35",
      ].join(" ")}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          const picked = event.target.files?.[0];
          if (picked) onFileSelected(picked);
          event.target.value = "";
        }}
      />

      {file ? (
        <div className="flex items-center gap-3 rounded-xl border border-forest/10 bg-white p-3 sm:p-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-forest-soft text-forest">
            <FileSpreadsheet className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">
              {file.name}
            </p>
            <p className="mt-0.5 text-xs text-muted">{formatBytes(file.size)}</p>
          </div>
          <button
            type="button"
            onClick={onClear}
            aria-label={`Remover ${file.name}`}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-cream hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="group flex w-full flex-col items-center justify-center gap-3 rounded-xl px-5 py-9 text-center transition-colors disabled:cursor-not-allowed sm:py-12"
        >
          <span
            className={[
              "flex size-12 items-center justify-center rounded-2xl border transition-all duration-200",
              disabled
                ? "border-line bg-white text-muted/60"
                : "border-line bg-white text-forest shadow-sm group-hover:-translate-y-0.5 group-hover:border-forest/25 group-hover:shadow-md",
            ].join(" ")}
          >
            <UploadCloud className="size-5" />
          </span>
          <span className="space-y-1">
            <span className="block text-sm font-semibold text-ink">
              {disabled
                ? "Selecione um banco para liberar o upload"
                : dragging
                  ? "Solte o arquivo aqui"
                  : "Arraste e solte o arquivo aqui"}
            </span>
            {!disabled && (
              <span className="block text-xs text-muted">
                ou clique para buscar no seu computador
              </span>
            )}
          </span>
          <span className="rounded-full border border-line bg-cream px-3 py-1 text-[11px] font-medium text-muted">
            PDF · XLSX · XLS · CSV &nbsp;·&nbsp; até 10 MB
          </span>
        </button>
      )}
    </div>
  );
}
