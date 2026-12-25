import * as XLSX from "xlsx";
import { z } from "zod";
import { CATEGORIES } from "./format";

export const importRowSchema = z.object({
  date: z.string().refine((val) => !Number.isNaN(new Date(val).getTime()), {
    message: "Fecha inválida (usa formato YYYY-MM-DD)",
  }),
  description: z.string().min(2, "Descripción muy corta").max(200),
  vendor: z.string().min(2, "Proveedor requerido").max(120),
  category: z.string().min(2, "Categoría requerida").max(80),
  type: z.enum(["INCOME", "EXPENSE"]),
  amount: z.number().positive("El monto debe ser mayor a 0"),
  reference: z.string().max(80).optional().nullable(),
});

export type ValidImportRow = z.infer<typeof importRowSchema>;

export interface ImportRowError {
  rowNumber: number;
  message: string;
}

export interface ParsedImportResult {
  validRows: ValidImportRow[];
  errors: ImportRowError[];
}

function normalizeHeader(key: string): string {
  return key
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function pickField(row: Record<string, unknown>, aliases: string[]): unknown {
  for (const [k, v] of Object.entries(row)) {
    if (aliases.includes(normalizeHeader(k))) {
      return v;
    }
  }
  return undefined;
}

function parseExcelDate(value: unknown): string {
  if (typeof value === "number") {
    // Excel serial date number
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      const m = String(parsed.m).padStart(2, "0");
      const d = String(parsed.d).padStart(2, "0");
      return `${parsed.y}-${m}-${d}`;
    }
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const str = String(value ?? "").trim();
  // Support DD/MM/YYYY
  const dmyMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
  }
  return str;
}

function parseAmount(value: unknown): number {
  if (typeof value === "number") return value;
  const cleaned = String(value ?? "")
    .replace(/[$\s]/g, "")
    .replace(/,/g, "");
  return Number(cleaned);
}

function normalizeType(
  rawType: unknown,
  rawAmount: number
): "INCOME" | "EXPENSE" {
  const text = normalizeHeader(String(rawType ?? ""));
  if (["income", "ingreso", "abono", "venta", "credito"].includes(text)) {
    return "INCOME";
  }
  if (["expense", "gasto", "egreso", "cargo", "debito"].includes(text)) {
    return "EXPENSE";
  }
  return rawAmount < 0 ? "EXPENSE" : "INCOME";
}

function normalizeCategory(rawCategory: unknown): string {
  const val = String(rawCategory ?? "").trim();
  if (!val) return "Otros";
  const match = CATEGORIES.find(
    (c) => normalizeHeader(c) === normalizeHeader(val)
  );
  return match ?? val;
}

export function normalizeImportRows(
  rawRows: Record<string, unknown>[]
): ParsedImportResult {
  const validRows: ValidImportRow[] = [];
  const errors: ImportRowError[] = [];

  rawRows.forEach((raw, idx) => {
    const rowNumber = idx + 2; // +2 accounting for header row
    const dateVal = parseExcelDate(
      pickField(raw, ["fecha", "date", "fec", "fecha_emision"])
    );
    const descriptionVal = String(
      pickField(raw, ["descripcion", "description", "glosa", "detalle", "concepto"]) ?? ""
    ).trim();
    const vendorVal = String(
      pickField(raw, ["proveedor", "vendor", "cliente", "comercio", "entidad"]) ?? ""
    ).trim();
    const categoryVal = normalizeCategory(
      pickField(raw, ["categoria", "category", "rubro", "cuenta"])
    );
    const rawAmount = parseAmount(
      pickField(raw, ["monto", "amount", "importe", "total", "valor"])
    );
    const typeVal = normalizeType(
      pickField(raw, ["tipo", "type", "movimiento"]),
      rawAmount
    );
    const refRaw = pickField(raw, ["referencia", "reference", "ref", "factura", "documento"]);
    const referenceVal = refRaw ? String(refRaw).trim() : null;

    const parsed = importRowSchema.safeParse({
      date: dateVal,
      description: descriptionVal,
      vendor: vendorVal,
      category: categoryVal,
      type: typeVal,
      amount: Math.abs(rawAmount),
      reference: referenceVal || null,
    });

    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join("; ");
      errors.push({ rowNumber, message: msg });
    } else {
      validRows.push(parsed.data);
    }
  });

  return { validRows, errors };
}

export function parseSpreadsheetBuffer(buffer: ArrayBuffer): ParsedImportResult {
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      validRows: [],
      errors: [{ rowNumber: 1, message: "El archivo no contiene hojas válidas." }],
    };
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });

  if (rawRows.length === 0) {
    return {
      validRows: [],
      errors: [{ rowNumber: 1, message: "El archivo está vacío." }],
    };
  }

  return normalizeImportRows(rawRows);
}
