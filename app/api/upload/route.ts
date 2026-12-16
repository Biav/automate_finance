import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { BANK_IDS, getBank } from "@/lib/banks";
import {
  ACCEPTED_EXTENSIONS,
  MAX_FILE_SIZE,
  formatBytes,
  getExtension,
  isAcceptedFile,
} from "@/lib/files";
import { extractPurchases } from "@/lib/pdf";
import type { Purchase } from "@/lib/upload";

export const runtime = "nodejs";

const STORAGE_DIR = path.join(process.cwd(), "storage", "uploads");

export async function POST(request: Request) {
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Não foi possível ler o envio. Tente novamente." },
      { status: 400 },
    );
  }

  const bankId = String(formData.get("bank") ?? "");
  const file = formData.get("file");

  if (!BANK_IDS.includes(bankId as (typeof BANK_IDS)[number])) {
    return NextResponse.json(
      { error: "Selecione um banco válido." },
      { status: 400 },
    );
  }

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Envie um arquivo." },
      { status: 400 },
    );
  }

  if (!isAcceptedFile(file.name)) {
    return NextResponse.json(
      {
        error: `Formato não suportado. Use ${ACCEPTED_EXTENSIONS.join(", ")}.`,
      },
      { status: 415 },
    );
  }

  if (file.size === 0) {
    return NextResponse.json(
      { error: "O arquivo enviado está vazio." },
      { status: 400 },
    );
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: `O arquivo passa do limite de ${formatBytes(MAX_FILE_SIZE)}.` },
      { status: 413 },
    );
  }

  const bank = getBank(bankId);
  const extension = getExtension(file.name);
  const id = randomUUID();
  const bytes = new Uint8Array(await file.arrayBuffer());

  // PDFs são processados em memória e descartados após a leitura das compras.
  // Nenhum PDF é salvo em disco.
  let purchases: Purchase[] | null = null;
  if (extension === ".pdf") {
    try {
      purchases = await extractPurchases(bytes);
    } catch (cause) {
      console.error("[upload] Falha ao ler as compras do PDF:", cause);
      purchases = [];
    }
  } else {
    await mkdir(STORAGE_DIR, { recursive: true });
    await writeFile(path.join(STORAGE_DIR, `${id}${extension}`), bytes);
    await writeFile(
      path.join(STORAGE_DIR, `${id}.json`),
      JSON.stringify(
        {
          id,
          bank: bankId,
          originalName: file.name,
          size: file.size,
          uploadedAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );
  }

  return NextResponse.json({
    id,
    bank: { id: bankId, name: bank?.name ?? bankId },
    fileName: file.name,
    size: file.size,
    uploadedAt: new Date().toISOString(),
    purchases,
  });
}
