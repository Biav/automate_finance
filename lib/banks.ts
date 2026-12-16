export const BANKS = [
  {
    id: "nubank",
    name: "Nubank",
    mark: "nu",
    tile: "bg-[#820ad1] text-white",
    markClass: "font-black lowercase tracking-tight",
  },
  {
    id: "outro",
    name: "Outro banco",
    mark: "＋",
    tile: "bg-white text-forest border border-line",
    markClass: "font-medium",
  },
] as const;

export type Bank = (typeof BANKS)[number];
export type BankId = Bank["id"];

export function getBank(id: string): Bank | undefined {
  return BANKS.find((bank) => bank.id === id);
}

export const BANK_IDS = BANKS.map((bank) => bank.id) as readonly BankId[];
