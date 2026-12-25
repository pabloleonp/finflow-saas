"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDownRight,
  CheckCircle2,
  DollarSign,
  FileSpreadsheet,
  GitCompareArrows,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn, formatCurrency, formatDate } from "@/lib/format";

interface SummaryResponse {
  kpis: {
    totalIncome: number;
    totalExpense: number;
    netBalance: number;
    totalTransactions: number;
    reconciledCount: number;
    pendingCount: number;
    flaggedCount: number;
    unmatchedStatements: number;
    reconciliationRate: number;
  };
  monthlyCashflow: {
    month: string;
    income: number;
    expense: number;
    net: number;
  }[];
  expensesByCategory: {
    category: string;
    amount: number;
  }[];
  recentTransactions: {
    id: string;
    date: string;
    description: string;
    vendor: string;
    category: string;
    type: string;
    amount: number;
    status: string;
  }[];
}

export function DashboardOverview() {
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/summary")
      .then((res) => res.json())
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-9 w-64 bg-gray-200 dark:bg-gray-800 rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-36 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800"
            />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 h-80 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800" />
          <div className="h-80 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 text-sm text-rose-600">
        No se pudo cargar el resumen financiero.
      </div>
    );
  }

  const { kpis, monthlyCashflow, expensesByCategory, recentTransactions } = data;
  const expenseRatio =
    kpis.totalIncome > 0
      ? Math.min(100, Math.round((kpis.totalExpense / kpis.totalIncome) * 100))
      : 0;
  const marginRatio = Math.max(0, 100 - expenseRatio);

  return (
    <div className="space-y-8">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Resumen ejecutivo de ingresos, gastos y conciliación bancaria
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/import"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Importar CSV/Excel
          </Link>
          <Link
            href="/dashboard/reconciliation"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-sm font-medium text-white shadow-sm transition-colors"
          >
            <GitCompareArrows className="w-4 h-4" />
            Conciliar ({kpis.unmatchedStatements})
          </Link>
        </div>
      </div>

      {/* KPI Stat Cards matching reference */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <DollarSign className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </div>
          <h3 className="font-medium text-gray-600 dark:text-gray-400 mb-1">
            Ingresos Totales
          </h3>
          <p
            data-testid="kpi-income"
            className="text-2xl font-bold text-gray-900 dark:text-gray-100"
          >
            {formatCurrency(kpis.totalIncome)}
          </p>
          <p className="text-sm text-green-600 dark:text-green-400 mt-1">
            +12% respecto al mes anterior
          </p>
        </div>

        <div className="p-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <Wallet className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </div>
          <h3 className="font-medium text-gray-600 dark:text-gray-400 mb-1">
            Balance Neto
          </h3>
          <p
            data-testid="kpi-net"
            className="text-2xl font-bold text-gray-900 dark:text-gray-100"
          >
            {formatCurrency(kpis.netBalance)}
          </p>
          <p className="text-sm text-green-600 dark:text-green-400 mt-1">
            Margen neto {marginRatio}%
          </p>
        </div>

        <div className="p-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <ArrowDownRight className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </div>
          <h3 className="font-medium text-gray-600 dark:text-gray-400 mb-1">
            Gastos Totales
          </h3>
          <p
            data-testid="kpi-expense"
            className="text-2xl font-bold text-gray-900 dark:text-gray-100"
          >
            {formatCurrency(kpis.totalExpense)}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {expensesByCategory.length} categorías activas
          </p>
        </div>

        <div className="p-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            </div>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </div>
          <h3 className="font-medium text-gray-600 dark:text-gray-400 mb-1">
            Tasa de Conciliación
          </h3>
          <p
            data-testid="kpi-reconciliation"
            className="text-2xl font-bold text-gray-900 dark:text-gray-100"
          >
            {kpis.reconciliationRate}%
          </p>
          <p className="text-sm text-orange-600 dark:text-orange-400 mt-1">
            {kpis.pendingCount} pendientes · {kpis.flaggedCount} observados
          </p>
        </div>
      </div>

      {/* Lower 3-Column Grid matching reference */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Recent Activity + Monthly Cashflow Chart */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                Actividad Reciente
              </h3>
              <Link
                href="/dashboard/transactions"
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium"
              >
                Ver todos
              </Link>
            </div>

            <div className="space-y-3">
              {recentTransactions.map((tx) => {
                const isIncome = tx.type === "INCOME";
                const isFlagged = tx.status === "FLAGGED";
                const isPending = tx.status === "PENDING";

                const badgeStyle = isFlagged
                  ? "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400"
                  : isIncome
                  ? "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400"
                  : isPending
                  ? "bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400"
                  : "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400";

                return (
                  <div
                    key={tx.id}
                    className="flex items-center space-x-4 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <div className={cn("p-2 rounded-lg shrink-0", badgeStyle)}>
                      {isIncome ? (
                        <DollarSign className="h-4 w-4" />
                      ) : (
                        <Activity className="h-4 w-4" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                        {tx.vendor}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {tx.description} · {tx.category}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={cn(
                          "text-sm font-semibold",
                          isIncome
                            ? "text-green-600 dark:text-green-400"
                            : "text-gray-900 dark:text-gray-100"
                        )}
                      >
                        {isIncome ? "+" : "-"}
                        {formatCurrency(tx.amount)}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        {formatDate(tx.date)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Monthly Cashflow Chart */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                Flujo de Caja Mensual
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Comparativa de ingresos vs gastos por mes (USD)
              </p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyCashflow} barGap={6}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#334155"
                    strokeOpacity={0.25}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12 }}
                    stroke="#94a3b8"
                  />
                  <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #334155",
                      backgroundColor: "#0f172a",
                      color: "#f8fafc",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="income"
                    name="Ingresos"
                    fill="#22c55e"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="expense"
                    name="Gastos"
                    fill="#3b82f6"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column: Quick Stats + Top Expense Categories */}
        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Métricas Rápidas
            </h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Tasa de Conciliación
                  </span>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {kpis.reconciliationRate}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all"
                    style={{ width: `${kpis.reconciliationRate}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Ratio Gastos / Ingresos
                  </span>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {expenseRatio}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-orange-500 h-2 rounded-full transition-all"
                    style={{ width: `${expenseRatio}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Margen Operativo
                  </span>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {marginRatio}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full transition-all"
                    style={{ width: `${marginRatio}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Top Categorías de Gasto
            </h3>
            <div className="space-y-3">
              {expensesByCategory.slice(0, 6).map((cat) => (
                <div
                  key={cat.category}
                  className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800/80 last:border-0"
                >
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {cat.category}
                  </span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatCurrency(cat.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
