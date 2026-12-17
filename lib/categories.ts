export const DEFAULT_CATEGORIES = [
  "Compras",
  "Streamings",
  "Taxi",
  "Ifood",
  "Supermercado",
  "Restaurante",
  "Transporte",
  "Saúde",
  "Outros",
] as const;

export type Category = string;

// Backward-compatible alias used by existing UI/rules.
export const CATEGORIES: readonly string[] = DEFAULT_CATEGORIES;

type Rule = {
  category: Category;
  test: (description: string) => boolean;
};

function has(text: string, needle: string): boolean {
  return text.includes(needle);
}

const RULES: Rule[] = [
  // Parcelamentos são sempre compras (ex: "Parcela 6/10")
  {
    category: "Compras",
    test: (d) => /\bparcela\s+\d+\s*\/\s*\d+/i.test(d),
  },
  // Ifood (ex: "Ifd*Nvs Lanches")
  {
    category: "Ifood",
    test: (d) => has(d, "ifd*") || has(d, "ifood"),
  },
  // Uber Eats antes de Uber (táxi)
  {
    category: "Ifood",
    test: (d) => has(d, "uber") && has(d, "eats"),
  },
  // Streamings
  {
    category: "Streamings",
    test: (d) => has(d, "netflix"),
  },
  {
    category: "Streamings",
    test: (d) => has(d, "spotify"),
  },
  {
    category: "Streamings",
    test: (d) => has(d, "microsoft"),
  },
  {
    category: "Streamings",
    test: (d) => has(d, "disney"),
  },
  {
    category: "Streamings",
    test: (d) => has(d, "amazonprime") || has(d, "prime video"),
  },
  // Taxi / mobilidade
  {
    category: "Taxi",
    test: (d) => has(d, "uber"),
  },
  {
    category: "Taxi",
    test: (d) => has(d, "99") && (has(d, "99app") || has(d, "99*") || has(d, "99 app")),
  },
  // Compras / marketplaces
  {
    category: "Compras",
    test: (d) => has(d, "mercadolivre") || has(d, "mercado livre") || has(d, "mercadoli"),
  },
  {
    category: "Compras",
    test: (d) => has(d, "shopee"),
  },
  {
    category: "Compras",
    test: (d) => has(d, "amazon"),
  },
  {
    category: "Compras",
    test: (d) => has(d, "magalu") || has(d, "magazine luiza"),
  },
  // Supermercado
  {
    category: "Supermercado",
    test: (d) => has(d, "carrefour"),
  },
  {
    category: "Supermercado",
    test: (d) => has(d, "supermerc") || has(d, "mercado"),
  },
];

export function categorize(description: string): Category {
  const normalized = description.toLowerCase().trim();

  for (const rule of RULES) {
    if (rule.test(normalized)) return rule.category;
  }

  return "Outros";
}
