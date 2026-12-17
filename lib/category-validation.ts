export const MAX_CATEGORY_NAME_LENGTH = 40;

// Allows letters (including accents), numbers, spaces and a small set of safe punctuation.
// This blocks quotes, semicolons, angle brackets and other chars commonly used in injection payloads.
const SAFE_CATEGORY_NAME_RE = /^[\p{L}\p{N}]+(?:[ \p{L}\p{N}\-_/&().+]*[\p{L}\p{N})])?$/u;

// Defense-in-depth: reject common SQL injection / script-ish patterns even if they somehow pass the allowlist.
const SUSPICIOUS_PATTERNS: RegExp[] = [
  /--/, // SQL line comment
  /\/\*/, // block comment start
  /;\s*\S/, // stacked statement
  /['"`;\\]/, // quotes / statement terminators / escapes
  /<[^>]*>/, // HTML/XML tags
  /\b(select|insert|update|delete|drop|alter|create|truncate|union|exec|execute)\b/i,
  /\b(or|and)\b\s+\d+\s*=\s*\d+/i, // tautologies like OR 1=1
];

export type CategoryValidationResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

export function normalizeCategoryName(name: string): string {
  // Remove control chars (including newlines/tabs) then collapse whitespace.
  const withoutControls = Array.from(name, (ch) => {
    const code = ch.charCodeAt(0);
    return code < 32 || code === 127 ? " " : ch;
  }).join("");
  return withoutControls.trim().replace(/\s+/g, " ");
}

export function categoryKey(name: string): string {
  return normalizeCategoryName(name).toLocaleLowerCase("pt-BR");
}

export function validateCategoryName(name: unknown): CategoryValidationResult {
  if (typeof name !== "string") {
    return { ok: false, error: "Nome da categoria é obrigatório." };
  }

  // Reject raw control chars/newlines explicitly (before normalization hides them).
  if (/[\u0000-\u001F\u007F]/.test(name)) {
    return { ok: false, error: "Nome da categoria contém caracteres inválidos." };
  }

  const normalized = normalizeCategoryName(name);
  if (!normalized) {
    return { ok: false, error: "Nome da categoria é obrigatório." };
  }
  if (normalized.length > MAX_CATEGORY_NAME_LENGTH) {
    return { ok: false, error: `Nome da categoria muito longo (máx. ${MAX_CATEGORY_NAME_LENGTH} caracteres).` };
  }
  if (!SAFE_CATEGORY_NAME_RE.test(normalized)) {
    return { ok: false, error: "Nome da categoria contém caracteres não permitidos." };
  }
  if (SUSPICIOUS_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return { ok: false, error: "Nome da categoria contém conteúdo não permitido." };
  }

  return { ok: true, value: normalized };
}

export function sanitizeCategoryName(name: unknown): string | null {
  const result = validateCategoryName(name);
  return result.ok ? result.value : null;
}

/** Dedupes by normalized case-insensitive key, keeping only safe/valid names. */
export function uniqueCategoryNames(names: unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const name of names) {
    const sanitized = sanitizeCategoryName(name);
    if (!sanitized) continue;
    const k = categoryKey(sanitized);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(sanitized);
  }

  return out;
}

export function sortCategoryNames(names: string[]): string[] {
  return [...names].sort((a, b) =>
    a.localeCompare(b, "pt-BR", { sensitivity: "base" }),
  );
}

export type MergeCategoryResult =
  | { ok: true; categories: string[]; created: boolean; category: string }
  | { ok: false; error: string };

/**
 * Pure merge logic: validates the new name, rejects duplicates, returns the next list.
 * `existing` should already contain defaults if they must be preserved.
 */
export function mergeCategory(existing: unknown[], name: unknown): MergeCategoryResult {
  const validated = validateCategoryName(name);
  if (!validated.ok) return validated;

  const normalized = validated.value;
  const categories = sortCategoryNames(uniqueCategoryNames(existing));
  const existingMatch = categories.find((item) => categoryKey(item) === categoryKey(normalized));

  if (existingMatch) {
    return { ok: true, categories, created: false, category: existingMatch };
  }

  const next = sortCategoryNames(uniqueCategoryNames([...categories, normalized]));
  return { ok: true, categories: next, created: true, category: normalized };
}
