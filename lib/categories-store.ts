import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_CATEGORIES } from "./categories.ts";
import {
  categoryKey,
  sortCategoryNames,
  uniqueCategoryNames,
  validateCategoryName,
} from "./category-validation.ts";

const STORAGE_DIR = path.join(process.cwd(), "storage");
export const CATEGORIES_FILE = path.join(STORAGE_DIR, "categories.json");

export type CategoriesStoreOptions = {
  filePath?: string;
};

function resolveFilePath(options?: CategoriesStoreOptions): string {
  return options?.filePath ?? CATEGORIES_FILE;
}

function sameList(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}

async function readStoredCategories(filePath: string): Promise<{ categories: string[]; exists: boolean }> {
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return { categories: [], exists: true };
    }
    return {
      categories: uniqueCategoryNames(parsed),
      exists: true,
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return { categories: [], exists: false };
    throw error;
  }
}

async function writeCategories(filePath: string, categories: string[]): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(categories, null, 2), "utf8");
}

export async function getCategories(options?: CategoriesStoreOptions): Promise<string[]> {
  const filePath = resolveFilePath(options);
  const stored = await readStoredCategories(filePath);
  // Seed/migrate: file is the source of truth, but we always ensure defaults exist.
  // Only safe names are kept (defense-in-depth against tampered storage).
  const categories = sortCategoryNames(
    uniqueCategoryNames([...DEFAULT_CATEGORIES, ...stored.categories]),
  );

  const shouldPersist = !stored.exists || !sameList(stored.categories, categories);
  if (shouldPersist) {
    await writeCategories(filePath, categories);
  }

  return categories;
}

export async function addCategory(
  name: unknown,
  options?: CategoriesStoreOptions,
): Promise<{ categories: string[]; created: boolean; category: string }> {
  const validated = validateCategoryName(name);
  if (!validated.ok) {
    throw new Error(validated.error);
  }

  const normalized = validated.value;
  const filePath = resolveFilePath(options);
  const categories = await getCategories({ filePath });
  const existing = categories.find((item) => categoryKey(item) === categoryKey(normalized));

  if (existing) {
    return { categories, created: false, category: existing };
  }

  const next = sortCategoryNames(uniqueCategoryNames([...categories, normalized]));
  await writeCategories(filePath, next);
  return { categories: next, created: true, category: normalized };
}
