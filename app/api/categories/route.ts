import { NextResponse } from "next/server";
import { addCategory, getCategories } from "@/lib/categories-store";

export const runtime = "nodejs";

export async function GET() {
  try {
    const categories = await getCategories();
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("[categories] GET failed:", error);
    return NextResponse.json(
      { error: "Não foi possível carregar as categorias." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body) || !("name" in body)) {
    return NextResponse.json(
      { error: "Corpo inválido. Envie um JSON no formato { \"name\": \"...\" }." },
      { status: 400 },
    );
  }

  // Pass the raw value to the store so it can validate the type/contents (no coercion).
  const name = (body as { name?: unknown }).name;

  try {
    const result = await addCategory(name);
    return NextResponse.json(result, { status: result.created ? 201 : 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Não foi possível salvar a categoria.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
