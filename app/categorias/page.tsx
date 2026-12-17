import { CategoryManager } from "@/components/category-manager";
import { getCategories } from "@/lib/categories-store";

export const dynamic = "force-dynamic";

export default async function CategoriasPage() {
  const categories = await getCategories();

  return (
    <main className="relative flex min-h-dvh items-start justify-center overflow-hidden px-4 py-10 sm:px-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="paper-texture absolute inset-0 opacity-70" />
        <div className="absolute -left-28 top-24 size-72 rounded-full bg-accent/25 blur-3xl" />
        <div className="absolute -right-32 bottom-20 size-96 rounded-full bg-forest-soft/80 blur-3xl" />
      </div>

      <CategoryManager initialCategories={categories} />
    </main>
  );
}
