import { extractText, getDocumentProxy } from "unpdf";
import { categorize } from "./categories";
import type { Purchase } from "./upload";

const TRANSACTION_LINE =
  /^(\d{2}\s+[A-Z]{3})\s+••••\s+(\d{4})\s+(.+?)\s+([−-]?R\$\s*[\d.]+,\d{2})$/;

/**
 * Lê apenas o bloco "TRANSAÇÕES" da fatura e devolve as compras.
 * Todo o restante do PDF (resumo, limites, parcelamentos, etc.) é ignorado.
 */
export async function extractPurchases(
  pdfBytes: Uint8Array,
): Promise<Purchase[]> {
  const pdf = await getDocumentProxy(pdfBytes);
  const { text } = await extractText(pdf, { mergePages: false });
  const pages = Array.isArray(text) ? text : [text];
  const purchases: Purchase[] = [];
  let insideTransactions = false;

  for (const page of pages) {
    for (const rawLine of page.split(/\r?\n/)) {
      const line = rawLine.trim();

      if (/^TRANSAÇÕES DE\b/.test(line)) {
        insideTransactions = true;
        continue;
      }

      if (/^Pagamentos\b/.test(line)) {
        insideTransactions = false;
        continue;
      }

      if (!insideTransactions) continue;

      const match = line.match(TRANSACTION_LINE);
      if (!match) continue;

      const description = match[3].trim();
      purchases.push({
        date: match[1],
        card: match[2],
        description,
        amount: match[4].replace("−", "-"),
        raw: line,
        category: categorize(description),
      });
    }
  }

  return purchases;
}
