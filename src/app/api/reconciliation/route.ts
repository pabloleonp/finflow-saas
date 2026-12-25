import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { findAutoMatches } from "@/lib/reconciliation";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("auto"),
    minScore: z.number().min(50).max(100).optional(),
  }),
  z.object({
    action: z.literal("manual"),
    transactionId: z.string().min(1),
    statementId: z.string().min(1),
    score: z.number().min(0).max(100).optional(),
  }),
  z.object({
    action: z.literal("unmatch"),
    statementId: z.string().min(1),
  }),
]);

export async function GET() {
  const { error } = await requireApiAuth("transactions:read");
  if (error) return error;

  const [pendingTransactions, unmatchedStatements, matchedStatements] =
    await Promise.all([
      prisma.transaction.findMany({
        where: {
          status: { in: ["PENDING", "FLAGGED"] },
          bankStatement: null,
        },
        orderBy: { date: "desc" },
      }),
      prisma.bankStatement.findMany({
        where: { status: "UNMATCHED" },
        orderBy: { date: "desc" },
      }),
      prisma.bankStatement.findMany({
        where: { status: "MATCHED" },
        orderBy: { updatedAt: "desc" },
        take: 20,
        include: {
          matchedTransaction: true,
        },
      }),
    ]);

  const suggestions = findAutoMatches(
    pendingTransactions,
    unmatchedStatements,
    70
  );

  return NextResponse.json({
    pendingTransactions,
    unmatchedStatements,
    matchedStatements,
    suggestions,
  });
}

export async function POST(request: Request) {
  const { error } = await requireApiAuth("reconciliation:run");
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Solicitud de conciliación inválida." },
        { status: 400 }
      );
    }

    const payload = parsed.data;

    if (payload.action === "auto") {
      const [pendingTransactions, unmatchedStatements] = await Promise.all([
        prisma.transaction.findMany({
          where: {
            status: { in: ["PENDING", "FLAGGED"] },
            bankStatement: null,
          },
        }),
        prisma.bankStatement.findMany({
          where: { status: "UNMATCHED" },
        }),
      ]);

      const matches = findAutoMatches(
        pendingTransactions,
        unmatchedStatements,
        payload.minScore ?? 70
      );

      if (matches.length === 0) {
        return NextResponse.json({
          matchedCount: 0,
          matches: [],
          message: "No se encontraron nuevas coincidencias automáticas.",
        });
      }

      const now = new Date();
      await prisma.$transaction(
        matches.flatMap((m) => [
          prisma.transaction.update({
            where: { id: m.transactionId },
            data: {
              status: "RECONCILED",
              reconciledAt: now,
              reconciliationNote: `Conciliación automática (${m.score}%): ${m.reasons.join(", ")}`,
            },
          }),
          prisma.bankStatement.update({
            where: { id: m.statementId },
            data: {
              status: "MATCHED",
              matchedTransactionId: m.transactionId,
              matchScore: m.score,
            },
          }),
        ])
      );

      return NextResponse.json({
        matchedCount: matches.length,
        matches,
        message: `Se conciliaron automáticamente ${matches.length} movimientos.`,
      });
    }

    if (payload.action === "manual") {
      const [tx, stmt] = await Promise.all([
        prisma.transaction.findUnique({ where: { id: payload.transactionId } }),
        prisma.bankStatement.findUnique({ where: { id: payload.statementId } }),
      ]);

      if (!tx || !stmt) {
        return NextResponse.json(
          { error: "Movimiento o extracto bancario no encontrado." },
          { status: 404 }
        );
      }

      const now = new Date();
      await prisma.$transaction([
        prisma.transaction.update({
          where: { id: tx.id },
          data: {
            status: "RECONCILED",
            reconciledAt: now,
            reconciliationNote: "Conciliación manual confirmada",
          },
        }),
        prisma.bankStatement.update({
          where: { id: stmt.id },
          data: {
            status: "MATCHED",
            matchedTransactionId: tx.id,
            matchScore: payload.score ?? 100,
          },
        }),
      ]);

      return NextResponse.json({ ok: true, message: "Conciliación manual aplicada." });
    }

    // unmatch
    const stmt = await prisma.bankStatement.findUnique({
      where: { id: payload.statementId },
    });
    if (!stmt || !stmt.matchedTransactionId) {
      return NextResponse.json(
        { error: "Extracto no conciliado o inexistente." },
        { status: 404 }
      );
    }

    await prisma.$transaction([
      prisma.transaction.update({
        where: { id: stmt.matchedTransactionId },
        data: {
          status: "PENDING",
          reconciledAt: null,
          reconciliationNote: null,
        },
      }),
      prisma.bankStatement.update({
        where: { id: stmt.id },
        data: {
          status: "UNMATCHED",
          matchedTransactionId: null,
          matchScore: null,
        },
      }),
    ]);

    return NextResponse.json({ ok: true, message: "Conciliación revertida." });
  } catch (err) {
    console.error("Reconciliation error:", err);
    return NextResponse.json(
      { error: "Error ejecutando la conciliación." },
      { status: 500 }
    );
  }
}
