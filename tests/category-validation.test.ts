import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { DEFAULT_CATEGORIES } from "../lib/categories.ts";
import {
  MAX_CATEGORY_NAME_LENGTH,
  categoryKey,
  mergeCategory,
  normalizeCategoryName,
  sanitizeCategoryName,
  sortCategoryNames,
  uniqueCategoryNames,
  validateCategoryName,
} from "../lib/category-validation.ts";
import { addCategory, getCategories } from "../lib/categories-store.ts";

async function withTempCategoriesFile(
  initial: unknown,
  fn: (filePath: string) => Promise<void>,
): Promise<void> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "categories-test-"));
  const filePath = path.join(dir, "categories.json");
  try {
    if (initial !== undefined) {
      await writeFile(filePath, JSON.stringify(initial, null, 2), "utf8");
    }
    await fn(filePath);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test("normalizeCategoryName trims and collapses whitespace", () => {
  assert.equal(normalizeCategoryName("  Mercado   Central  "), "Mercado Central");
});

test("validateCategoryName accepts a valid name and normalizes it", () => {
  const result = validateCategoryName("  Feira   /  Sacolão  ");
  assert.deepEqual(result, { ok: true, value: "Feira / Sacolão" });
});

test("validateCategoryName rejects empty or non-string values", () => {
  assert.equal(validateCategoryName("").ok, false);
  assert.equal(validateCategoryName("   ").ok, false);
  assert.equal(validateCategoryName(null).ok, false);
  assert.equal(validateCategoryName(123).ok, false);
});

test("validateCategoryName rejects overly long names", () => {
  const longName = "a".repeat(MAX_CATEGORY_NAME_LENGTH + 1);
  const result = validateCategoryName(longName);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /máx/i);
});

test("validateCategoryName rejects control characters", () => {
  const result = validateCategoryName("Farmácia\nDROP");
  assert.equal(result.ok, false);
});

test("validateCategoryName rejects SQL injection-like payloads", () => {
  const payloads = [
    "Compras; DROP TABLE categories;--",
    "' OR 1=1 --",
    "Mercado' OR '1'='1",
    "Saúde/**/DROP",
    "admin\"; DELETE FROM x; --",
    "Teste UNION SELECT * FROM users",
  ];

  for (const payload of payloads) {
    const result = validateCategoryName(payload);
    assert.equal(result.ok, false, `payload should be rejected: ${payload}`);
  }
});

test("validateCategoryName rejects HTML/script-ish content", () => {
  const result = validateCategoryName("<script>alert(1)</script>");
  assert.equal(result.ok, false);
});

test("sanitizeCategoryName returns null for invalid input", () => {
  assert.equal(sanitizeCategoryName("ok"), "ok");
  assert.equal(sanitizeCategoryName("'; DROP TABLE x; --"), null);
});

test("uniqueCategoryNames removes duplicates case-insensitively and drops invalid entries", () => {
  const result = uniqueCategoryNames([
    "Mercado",
    "  mercado  ",
    "MERCADO",
    "Farmácia",
    "farmácia",
    "' OR 1=1 --",
    "",
    42,
  ]);
  assert.deepEqual(result, ["Mercado", "Farmácia"]);
});

test("mergeCategory rejects duplicate (case/space-insensitive)", () => {
  const result = mergeCategory(["Mercado", "Farmácia"], "  mercado  ");
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.created, false);
    assert.equal(result.category, "Mercado");
    assert.deepEqual(result.categories, ["Farmácia", "Mercado"]);
  }
});

test("mergeCategory adds a new safe category", () => {
  const result = mergeCategory(["Mercado"], "Viagem");
  assert.deepEqual(result, {
    ok: true,
    categories: ["Mercado", "Viagem"],
    created: true,
    category: "Viagem",
  });
});

test("mergeCategory keeps categories sorted alphabetically (pt-BR)", () => {
  const result = mergeCategory(["Mercado", "Viagem"], "Academia");
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.created, true);
    assert.deepEqual(result.categories, ["Academia", "Mercado", "Viagem"]);
  }
});

test("mergeCategory rejects SQL injection payloads and keeps list unchanged", () => {
  const original = ["Mercado", "Farmácia"];
  const result = mergeCategory(original, "x'; DROP TABLE categories; --");
  assert.equal(result.ok, false);
  assert.deepEqual(original, ["Mercado", "Farmácia"]);
});

test("categoryKey normalizes case and whitespace consistently", () => {
  assert.equal(categoryKey("  Feira   / Sacolão "), categoryKey("feira / sacolão"));
});

test("getCategories seeds defaults when file is missing and persists full list", async () => {
  await withTempCategoriesFile(undefined, async (filePath) => {
    const categories = await getCategories({ filePath });
    const expected = sortCategoryNames([...DEFAULT_CATEGORIES]);
    assert.deepEqual(categories, expected);

    const stored = JSON.parse(await readFile(filePath, "utf8")) as unknown;
    assert.deepEqual(stored, expected);
  });
});

test("getCategories migrates old custom-only file to full list (defaults + customs)", async () => {
  await withTempCategoriesFile(["Feira / Sacolão", "Gás"], async (filePath) => {
    const categories = await getCategories({ filePath });
    const expected = sortCategoryNames([...DEFAULT_CATEGORIES, "Feira / Sacolão", "Gás"]);
    assert.deepEqual(categories, expected);

    const stored = JSON.parse(await readFile(filePath, "utf8")) as unknown;
    assert.deepEqual(stored, expected);
  });
});

test("getCategories drops invalid/tampered entries from storage", async () => {
  await withTempCategoriesFile(
    ["Mercado", "' OR 1=1 --", "  mercado  ", "<b>Bad</b>", "Farmácia"],
    async (filePath) => {
      const categories = await getCategories({ filePath });
      const expected = sortCategoryNames([...DEFAULT_CATEGORIES, "Mercado", "Farmácia"]);
      assert.deepEqual(categories, expected);

      const stored = JSON.parse(await readFile(filePath, "utf8")) as string[];
      assert.deepEqual(stored, expected);
      assert.ok(!stored.includes("' OR 1=1 --"));
      assert.ok(!stored.includes("<b>Bad</b>"));
    },
  );
});

test("addCategory rejects duplicates (case/space-insensitive) without writing a duplicate", async () => {
  await withTempCategoriesFile(["Mercado"], async (filePath) => {
    const result = await addCategory("  MERCADO   ", { filePath });
    assert.equal(result.created, false);
    assert.equal(result.category, "Mercado");

    const stored = JSON.parse(await readFile(filePath, "utf8")) as string[];
    assert.deepEqual(stored, sortCategoryNames([...DEFAULT_CATEGORIES, "Mercado"]));
    const mercadoCount = stored.filter((x) => x.toLocaleLowerCase("pt-BR") === "mercado").length;
    assert.equal(mercadoCount, 1);
  });
});

test("addCategory rejects SQL injection payload and does not persist it", async () => {
  await withTempCategoriesFile(["Mercado"], async (filePath) => {
    await assert.rejects(
      () => addCategory("x'; DROP TABLE categories; --", { filePath }),
      /não permitido|caracteres/i,
    );

    // Invalid input must not be persisted; storage remains untouched.
    const stored = JSON.parse(await readFile(filePath, "utf8")) as string[];
    assert.deepEqual(stored, ["Mercado"]);
    assert.ok(!stored.some((entry) => entry.toLowerCase().includes("drop table")));
  });
});

test("addCategory persists a new valid category", async () => {
  await withTempCategoriesFile(["Mercado"], async (filePath) => {
    const result = await addCategory("Viagem", { filePath });
    assert.equal(result.created, true);
    assert.equal(result.category, "Viagem");
    assert.ok(result.categories.includes("Viagem"));

    const stored = JSON.parse(await readFile(filePath, "utf8")) as string[];
    assert.ok(stored.includes("Viagem"));
  });
});

test("addCategory keeps the stored list sorted alphabetically (pt-BR)", async () => {
  await withTempCategoriesFile(["Mercado", "Viagem"], async (filePath) => {
    const result = await addCategory("Academia", { filePath });
    assert.equal(result.created, true);

    const expected = sortCategoryNames([...DEFAULT_CATEGORIES, "Mercado", "Viagem", "Academia"]);
    assert.deepEqual(result.categories, expected);

    const stored = JSON.parse(await readFile(filePath, "utf8")) as string[];
    assert.deepEqual(stored, expected);
  });
});
