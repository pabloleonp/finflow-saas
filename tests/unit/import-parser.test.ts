import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import {
  normalizeImportRows,
  parseSpreadsheetBuffer,
} from "@/lib/import-parser";

describe("CSV / Excel Import Parser", () => {
  it("normalizes Spanish headers, DD/MM/YYYY dates, and infers EXPENSE from negative amount", () => {
    const { validRows, errors } = normalizeImportRows([
      {
        Fecha: "21/12/2026",
        Descripción: "Suscripción Datadog APM",
        Proveedor: "Datadog Inc.",
        Categoría: "Infraestructura Cloud",
        Monto: "-450",
        Referencia: "DD-202612",
      },
    ]);

    expect(errors).toHaveLength(0);
    expect(validRows).toHaveLength(1);
    expect(validRows[0]).toEqual({
      date: "2026-12-21",
      description: "Suscripción Datadog APM",
      vendor: "Datadog Inc.",
      category: "Infraestructura Cloud",
      type: "EXPENSE",
      amount: 450,
      reference: "DD-202612",
    });
  });

  it("collects row-level validation errors without discarding valid rows", () => {
    const { validRows, errors } = normalizeImportRows([
      {
        date: "2026-12-22",
        description: "Pago cliente Norte",
        vendor: "Grupo Norte",
        category: "Ventas SaaS",
        type: "INCOME",
        amount: 3200,
      },
      {
        date: "not-a-date",
        description: "X",
        vendor: "",
        category: "Otros",
        type: "EXPENSE",
        amount: 0,
      },
    ]);

    expect(validRows).toHaveLength(1);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.rowNumber).toBe(3);
  });

  it("parses an XLSX binary buffer cleanly", () => {
    const sheet = XLSX.utils.json_to_sheet([
      {
        fecha: "2026-12-24",
        descripcion: "Compra licencias JetBrains",
        proveedor: "JetBrains s.r.o.",
        categoria: "Software & SaaS",
        tipo: "GASTO",
        monto: 699,
        referencia: "JB-2026",
      },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Gastos");
    const nodeBuf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    const arrayBuffer = nodeBuf.buffer.slice(
      nodeBuf.byteOffset,
      nodeBuf.byteOffset + nodeBuf.byteLength
    );

    const parsed = parseSpreadsheetBuffer(arrayBuffer as ArrayBuffer);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.validRows).toHaveLength(1);
    expect(parsed.validRows[0]?.vendor).toBe("JetBrains s.r.o.");
    expect(parsed.validRows[0]?.type).toBe("EXPENSE");
  });
});
