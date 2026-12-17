import type { Category } from "./categories";

export type Purchase = {
  date: string;
  card: string;
  description: string;
  amount: string;
  raw: string;
  category: Category;
};

export type UploadResult = {
  id: string;
  bank: { id: string; name: string };
  fileName: string;
  size: number;
  uploadedAt: string;
  purchases?: Purchase[] | null;
};
