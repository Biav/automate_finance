# Importação de extratos bancários

Página de importação de extratos bancários: o usuário escolhe o banco, envia a planilha e recebe a confirmação do envio. Construída com **Next.js 16**, **React 19** e **Tailwind CSS 4**.

## Rodando o projeto

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

Build de produção:

```bash
npm run build
npm start
```

## O que está pronto

- **Etapa 1 — Escolher o banco:** grade com Nubank e a opção “Outro banco”.
- **Etapa 2 — Enviar o arquivo:** upload por clique ou arrastar e soltar, com validação de formato (`.pdf`, `.xlsx`, `.xls`, `.csv`), limite de 10 MB, remoção do arquivo e estado de envio.
- **Confirmação:** contagem de compras encontradas e opção de enviar outro arquivo.
- **Leitura do PDF:** ao enviar um PDF, a rota extrai apenas o bloco `TRANSAÇÕES` da fatura e devolve as compras. A lista aparece abaixo da caixa de upload, ignorando resumo, limites, parcelamentos e demais informações.
- **Backend:** `POST /api/upload` valida os dados novamente no servidor. PDFs são lidos em memória e **não são salvos**; os demais formatos são gravados em `storage/uploads/` (ignorada pelo Git).

## Upload pelo terminal

Com o servidor rodando (`npm run dev`), é possível enviar uma planilha direto pela linha de comando:

```bash
npm run upload -- nubank ./extrato.xlsx
npm run upload -- outro ./extrato.csv
```

O script valida banco, formato e tamanho antes de chamar a mesma API usada pela página. Para mudar a URL do servidor:

```bash
APP_URL=http://localhost:3000 npm run upload -- nubank ./extrato.xlsx
```

Também dá para usar `curl`:

```bash
curl -X POST http://localhost:3000/api/upload \
  -F "bank=nubank" \
  -F "file=@./extrato.xlsx"
```

## Estrutura

```
app/
  page.tsx              # página com o fluxo de importação
  layout.tsx            # metadata e layout raiz
  globals.css           # tema Tailwind (cores, fontes, animações)
  api/upload/route.ts   # recebe e valida o upload
components/
  import-flow.tsx       # estado das etapas e envio
  dropzone.tsx          # área de upload
  purchase-list.tsx     # lista de compras extraídas do PDF
lib/
  banks.ts              # lista de bancos
  files.ts              # regras de arquivo (formatos e tamanho)
  pdf.ts                # extrai somente as compras do PDF
  upload.ts             # tipos do resultado do upload
```

> Os PDFs não são armazenados. Para os demais formatos, o armazenamento em disco funciona localmente; em um deploy serverless (ex.: Vercel), troque o `fs` da rota por um storage externo (S3, R2, etc.) ou remova a gravação.
