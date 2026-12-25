import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

const MONTH_NAMES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

export async function GET() {
  const { error } = await requireApiAuth("transactions:read");
  if (error) return error;

  const [transactions, unmatchedStatements] = await Promise.all([
    prisma.transaction.findMany({
      orderBy: { date: "desc" },
    }),
    prisma.bankStatement.count({
      where: { status: "UNMATCHED" },
    }),
  ]);

  let totalIncome = 0;
  let totalExpense = 0;
  let reconciledCount = 0;
  let pendingCount = 0;
  let flaggedCount = 0;

  const monthlyMap = new Map<
    string,
    { key: string; month: string; income: number; expense: number }
  >();
  const categoryMap = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type === "INCOME") {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
      categoryMap.set(
        tx.category,
        (categoryMap.get(tx.category) ?? 0) + tx.amount
      );
    }

    if (tx.status === "RECONCILED") reconciledCount++;
    else if (tx.status === "FLAGGED") flaggedCount++;
    else pendingCount++;

    const year = tx.date.getUTCFullYear();
    const monthIndex = tx.date.getUTCMonth();
    const key = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
    const label = `${MONTH_NAMES[monthIndex]} ${String(year).slice(2)}`;

    const entry = monthlyMap.get(key) ?? {
      key,
      month: label,
      income: 0,
      expense: 0,
    };
    if (tx.type === "INCOME") entry.income += tx.amount;
    else entry.expense += tx.amount;
    monthlyMap.set(key, entry);
  }

  const monthlyCashflow = Array.from(monthlyMap.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .map(({ month, income, expense }) => ({
      month,
      income: Math.round(income),
      expense: Math.round(expense),
      net: Math.round(income - expense),
    }));

  const expensesByCategory = Array.from(categoryMap.entries())
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount),
    }))
    .sort((a, b) => b.amount - a.amount);

  return NextResponse.json({
    kpis: {
      totalIncome,
      totalExpense,
      netBalance: totalIncome - totalExpense,
      totalTransactions: transactions.length,
      reconciledCount,
      pendingCount,
      flaggedCount,
      unmatchedStatements,
      reconciliationRate:
        transactions.length > 0
          ? Math.round((reconciledCount / transactions.length) * 100)
          : 0,
    },
    monthlyCashflow,
    expensesByCategory,
    recentTransactions: transactions.slice(0, 6),
  });
}
