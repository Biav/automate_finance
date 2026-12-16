import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Importação de extratos bancários",
  description:
    "Escolha o banco e envie a planilha do seu extrato para organizar seus lançamentos automaticamente.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
