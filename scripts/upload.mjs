#!/usr/bin/env node
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const SUPPORTED_BANKS = ["nubank", "outro"];
const ACCEPTED_EXTENSIONS = [".pdf", ".xlsx", ".xls", ".csv"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const BASE_URL = process.env.APP_URL ?? "http://localhost:3000";

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

const [bank, fileArg] = process.argv.slice(2);

if (!bank || !fileArg) {
  console.log(`
Uso: npm run upload -- <banco> <arquivo>

Bancos aceitos: ${SUPPORTED_BANKS.join(", ")}
Formatos: ${ACCEPTED_EXTENSIONS.join(", ")} (até 10 MB)

Exemplo:
  npm run upload -- nubank ./extrato.xlsx
`);
  process.exit(0);
}

if (!SUPPORTED_BANKS.includes(bank)) {
  fail(`Banco inválido: "${bank}". Use: ${SUPPORTED_BANKS.join(" ou ")}.`);
}

const filePath = path.resolve(fileArg);
const extension = path.extname(filePath).toLowerCase();

if (!ACCEPTED_EXTENSIONS.includes(extension)) {
  fail(`Formato não suportado (${extension || "sem extensão"}). Use ${ACCEPTED_EXTENSIONS.join(", ")}.`);
}

let info;
try {
  info = await stat(filePath);
} catch {
  fail(`Arquivo não encontrado: ${filePath}`);
}

if (!info.isFile()) fail(`Isso não é um arquivo: ${filePath}`);
if (info.size === 0) fail("O arquivo está vazio.");
if (info.size > MAX_FILE_SIZE) {
  fail(`O arquivo tem ${formatBytes(info.size)}. O limite é 10 MB.`);
}

const form = new FormData();
form.append("bank", bank);
form.append(
  "file",
  new Blob([await readFile(filePath)]),
  path.basename(filePath),
);

console.log(`\nEnviando ${path.basename(filePath)} (${formatBytes(info.size)}) para ${BASE_URL}...`);

let response;
try {
  response = await fetch(`${BASE_URL}/api/upload`, {
    method: "POST",
    body: form,
  });
} catch {
  fail(
    `Não foi possível conectar em ${BASE_URL}. O servidor está rodando? Inicie com "npm run dev".`,
  );
}

const payload = await response.json().catch(() => null);

if (!response.ok) {
  fail(payload?.error ?? `Falha no upload (HTTP ${response.status}).`);
}

const purchases = Array.isArray(payload.purchases) ? payload.purchases : null;

console.log(`
✔ Upload concluído

  Banco:      ${payload.bank.name}
  Arquivo:    ${payload.fileName}
  Tamanho:    ${formatBytes(payload.size)}
  Protocolo:  #${payload.id.slice(0, 8).toUpperCase()}${
    purchases ? `\n  Compras:    ${purchases.length}` : ""
  }
`);
