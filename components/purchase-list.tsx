import type { Purchase } from "@/lib/upload";

export function PurchaseList({ purchases }: { purchases: Purchase[] }) {
  return (
    <div className="border-t border-line pt-5">
      <h3 className="text-sm font-semibold tracking-[-0.01em] text-ink">
        Compras
      </h3>

      {purchases.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-line bg-cream/50 px-4 py-6 text-center text-xs text-muted">
          Nenhuma compra encontrada neste PDF.
        </p>
      ) : (
        <div className="mt-3 overflow-hidden rounded-xl border border-line bg-white">
          <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-3 border-b border-line bg-cream/60 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted sm:grid-cols-[minmax(0,1fr)_6.5rem]">
            <span>Compra</span>
            <span className="text-right">Valor</span>
          </div>

          <ul className="max-h-[26rem] divide-y divide-line/80 overflow-y-auto">
            {purchases.map((purchase, index) => (
              <li
                key={`${purchase.raw}-${index}`}
                className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-start gap-3 px-3.5 py-3 sm:grid-cols-[minmax(0,1fr)_6.5rem]"
              >
                <div className="min-w-0 text-[12.5px] leading-relaxed">
                  <span className="font-medium text-ink">{purchase.date}</span>{" "}
                  <span className="text-muted">•••• {purchase.card}</span>{" "}
                  <span className="text-ink">{purchase.description}</span>
                </div>
                <span className="whitespace-nowrap text-right text-[12.5px] font-semibold tabular-nums text-forest">
                  {purchase.amount}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
