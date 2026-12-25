import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

const updateSchema = z.object({
  date: z.string().optional(),
  description: z.string().min(2).max(200).optional(),
  vendor: z.string().min(2).max(120).optional(),
  category: z.string().min(2).max(80).optional(),
  type: z.enum(["INCOME", "EXPENSE"]).optional(),
  amount: z.coerce.number().positive().optional(),
  reference: z.string().max(80).nullable().optional(),
  status: z.enum(["PENDING", "RECONCILED", "FLAGGED"]).optional(),
  reconciliationNote: z.string().max(300).nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireApiAuth("transactions:write");
  if (error) return error;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Datos inválidos" },
      { status: 400 }
    );
  }

  const existing = await prisma.transaction.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Transacción no encontrada." },
      { status: 404 }
    );
  }

  const d = parsed.data;
  const updated = await prisma.transaction.update({
    where: { id },
    data: {
      ...(d.date ? { date: new Date(d.date) } : {}),
      ...(d.description !== undefined ? { description: d.description } : {}),
      ...(d.vendor !== undefined ? { vendor: d.vendor } : {}),
      ...(d.category !== undefined ? { category: d.category } : {}),
      ...(d.type !== undefined ? { type: d.type } : {}),
      ...(d.amount !== undefined ? { amount: d.amount } : {}),
      ...(d.reference !== undefined ? { reference: d.reference } : {}),
      ...(d.status !== undefined
        ? {
            status: d.status,
            reconciledAt: d.status === "RECONCILED" ? new Date() : null,
          }
        : {}),
      ...(d.reconciliationNote !== undefined
        ? { reconciliationNote: d.reconciliationNote }
        : {}),
    },
  });

  return NextResponse.json({ item: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireApiAuth("transactions:delete");
  if (error) return error;

  const { id } = await context.params;
  const existing = await prisma.transaction.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Transacción no encontrada." },
      { status: 404 }
    );
  }

  await prisma.transaction.delete({ where: { id } });
  return NextResponse.json({ deleted: true, id });
}
