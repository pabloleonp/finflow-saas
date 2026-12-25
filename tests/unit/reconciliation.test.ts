import { describe, expect, it } from "vitest";
import { findAutoMatches, scoreMatch } from "@/lib/reconciliation";

describe("Auto-Reconciliation Engine", () => {
  it("scores an exact income match with matching reference and close date >= 95", () => {
    const tx = {
      id: "tx-1",
      date: "2026-12-04T10:00:00Z",
      description: "Pago factura cliente Constructora Valle",
      vendor: "Constructora Valle S.A.",
      type: "INCOME",
      amount: 18500,
      reference: "FAC-1102",
    };

    const stmt = {
      id: "st-1",
      date: "2026-12-05T08:00:00Z",
      description: "ABONO TRANSF CONSTRUCTORA VALLE SA FAC-1102",
      amount: 18500,
      reference: "FAC-1102",
    };

    const { score, reasons } = scoreMatch(tx, stmt);
    expect(score).toBeGreaterThanOrEqual(95);
    expect(reasons).toContain("Monto exacto");
    expect(reasons).toContain("Referencia FAC-1102");
  });

  it("rejects matches when transaction type and bank statement sign conflict", () => {
    const tx = {
      id: "tx-1",
      date: "2026-12-04T10:00:00Z",
      description: "Factura cloud AWS",
      vendor: "Amazon Web Services",
      type: "EXPENSE",
      amount: 2640,
      reference: "AWS-202612",
    };

    const stmt = {
      id: "st-1",
      date: "2026-12-04T10:00:00Z",
      description: "ABONO AMAZON WEB SERVICES",
      amount: 2640, // positive credit instead of debit
      reference: "AWS-202612",
    };

    expect(scoreMatch(tx, stmt).score).toBe(0);
  });

  it("rejects matches outside the 7-day window", () => {
    const tx = {
      id: "tx-1",
      date: "2026-11-01T10:00:00Z",
      description: "Arriendo oficina",
      vendor: "WeWork",
      type: "EXPENSE",
      amount: 2400,
      reference: "OFI-1",
    };
    const stmt = {
      id: "st-1",
      date: "2026-11-20T10:00:00Z",
      description: "TEF WEWORK OFI-1",
      amount: -2400,
      reference: "OFI-1",
    };

    expect(scoreMatch(tx, stmt).score).toBe(0);
  });

  it("selects unique 1-to-1 optimal pairs sorted by confidence", () => {
    const transactions = [
      {
        id: "tx-a",
        date: "2026-12-10T10:00:00Z",
        description: "Factura AWS",
        vendor: "Amazon Web Services",
        type: "EXPENSE",
        amount: 2640,
        reference: "AWS-12",
      },
      {
        id: "tx-b",
        date: "2026-12-10T10:00:00Z",
        description: "Otro gasto mismo monto",
        vendor: "Otro Proveedor",
        type: "EXPENSE",
        amount: 2640,
        reference: "OTR-99",
      },
    ];

    const statements = [
      {
        id: "st-a",
        date: "2026-12-10T12:00:00Z",
        description: "CARGO AMAZON WEB SERVICES AWS-12",
        amount: -2640,
        reference: "AWS-12",
      },
    ];

    const matches = findAutoMatches(transactions, statements, 70);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.transactionId).toBe("tx-a");
    expect(matches[0]?.statementId).toBe("st-a");
  });
});
