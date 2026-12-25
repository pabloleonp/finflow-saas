import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

const createTransactionSchema = z.object({
  date: z.string().refine((v) => !Number.isNaN(new Date(v).getTime()), {
    message: "Fecha inválida",
  }),
  description: z.string().min(2).max(200),
  vendor: z.string().min(2).max(120),
  category: z.string().min(2).max(80),
  type: z.enum(["INCOME", "EXPENSE"]),
  amount: z.coerce.number().positive("El monto debe ser positivo"),
  reference: z.string().max(80).optional().nullable(),
  status: z.enum(["PENDING", "RECONCILED", "FLAGGED"]).optional(),
});

export async function GET(request: Request) {
  const { error } = await requireApiAuth("transactions:read");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const type = searchParams.get("type") || "";
  const category = searchParams.get("category") || "";
  const status = searchParams.get("status") || "";
  const dateFrom = searchParams.get("dateFrom") || "";
  const dateTo = searchParams.get("dateTo") || "";
  const minAmount = searchParams.get("minAmount");
  const maxAmount = searchParams.get("maxAmount");
  const sortBy = searchParams.get("sortBy") || "date";
  const sortDir = searchParams.get("sortDir") === "asc" ? "asc" : "desc";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(
    200,
    Math.max(1, Number(searchParams.get("pageSize") || 50))
  );

  const where: Prisma.TransactionWhereInput = {};

  if (search) {
    where.OR = [
      { description: { contains: search } },
      { vendor: { contains: search } },
      { reference: { contains: search } },
      { category: { contains: search } },
    ];
  }
  if (type === "INCOME" || type === "EXPENSE") {
    where.type = type;
  }
  if (category && category !== "ALL") {
    where.category = category;
  }
  if (status === "RECONCILED" || status === "PENDING" || status === "FLAGGED") {
    where.status = status;
  }
  if (dateFrom || dateTo) {
    where.date = {};
    if (dateFrom) where.date.gte = new Date(`${dateFrom}T00:00:00Z`);
    if (dateTo) where.date.lte = new Date(`${dateTo}T23:59:59Z`);
  }
  if (minAmount || maxAmount) {
    where.amount = {};
    if (minAmount && !Number.isNaN(Number(minAmount))) {
      where.amount.gte = Number(minAmount);
    }
    if (maxAmount && !Number.isNaN(Number(maxAmount))) {
      where.amount.lte = Number(maxAmount);
    }
  }

  const allowedSortFields = ["date", "amount", "vendor", "category", "status"];
  const orderField = allowedSortFields.includes(sortBy) ? sortBy : "date";

  const [total, items, allMatching] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      orderBy: { [orderField]: sortDir },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        bankStatement: {
          select: { id: true, bankName: true, matchScore: true },
        },
      },
    }),
    prisma.transaction.findMany({
      where,
      select: { type: true, amount: true, status: true },
    }),
  ]);

  const totalIncome = allMatching
    .filter((t) => t.type === "INCOME")
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = allMatching
    .filter((t) => t.type === "EXPENSE")
    .reduce((acc, t) => acc + t.amount, 0);
  const reconciledCount = allMatching.filter(
    (t) => t.status === "RECONCILED"
  ).length;

  return NextResponse.json({
    items,
    pagination: {
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
    summary: {
      totalIncome,
      totalExpense,
      netBalance: totalIncome - totalExpense,
      reconciledCount,
      reconciliationRate:
        total > 0 ? Math.round((reconciledCount / total) * 100) : 0,
    },
  });
}

export async function POST(request: Request) {
  const { user, error } = await requireApiAuth("transactions:write");
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = createTransactionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const created = await prisma.transaction.create({
      data: {
        date: new Date(data.date),
        description: data.description.trim(),
        vendor: data.vendor.trim(),
        category: data.category.trim(),
        type: data.type,
        amount: data.amount,
        reference: data.reference?.trim() || null,
        status: data.status ?? "PENDING",
        reconciledAt: data.status === "RECONCILED" ? new Date() : null,
        createdById: user.id,
      },
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error("Create transaction error:", err);
    return NextResponse.json(
      { error: "No se pudo crear la transacción." },
      { status: 500 }
    );
  }
}
