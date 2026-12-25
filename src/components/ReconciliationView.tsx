"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  GitCompareArrows,
  Lock,
  Sparkles,
  Undo2,
} from "lucide-react";
import { cn, formatCurrency, formatDate } from "@/lib/format";
import { hasPermission, type Role } from "@/lib/rbac";

interface PendingTx {
  id: string;
  date: string;
  description: string;
  vendor: string;
  category: string;
  type: string;
  amount: number;
  reference: string | null;
  status: string;
}

interface BankStmt {
  id: string;
  date: string;
  description: string;
  amount: number;
  reference: string | null;
  bankName: string;
  status: string;
  matchScore: number | null;
  matchedTransaction?: PendingTx | null;
}

interface Suggestion {
  transactionId: string;
  statementId: string;
  score: number;
  reasons: string[];
}

interface ReconciliationData {
  pendingTransactions: PendingTx[];
  unmatchedStatements: BankStmt[];
  matchedStatements: BankStmt[];
  suggestions: Suggestion[];
}

export function ReconciliationView({ role }: { role: Role }) {
  const canReconcile = hasPermission(role, "reconciliation:run");
  const [data, setData] = useState<ReconciliationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reconciliation");
      const json = await res.json();
      setData(json);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function runAutoReconcile() {
    setRunning(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/reconciliation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "auto", minScore: 70 }),
      });
      const json = await res.json();
      setFeedback(json.message || json.error);
      await loadData();
    } finally {
      setRunning(false);
    }
  }

  async function confirmMatch(transactionId: string, statementId: string, score: number) {
    setRunning(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/reconciliation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "manual", transactionId, statementId, score }),
      });
      const json = await res.json();
      setFeedback(json.message || json.error);
      await loadData();
    } finally {
      setRunning(false);
    }
  }

  async function unmatchStatement(statementId: string) {
    setRunning(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/reconciliation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unmatch", statementId }),
      });
      const json = await res.json();
      setFeedback(json.message || json.error);
      await loadData();
    } finally {
      setRunning(false);
    }
  }

  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-72 bg-slate-200 rounded-lg" />
        <div className="h-48 bg-white rounded-2xl border border-slate-200" />
      </div>
    );
  }

  const txMap = new Map(data.pendingTransactions.map((t) => [t.id, t]));
  const stmtMap = new Map(data.unmatchedStatements.map((s) => [s.id, s]));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
            Conciliación Bancaria Automática
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Cruza extractos bancarios contra movimientos internos por monto, ventana de fechas (±7 días), referencia y proveedor.
          </p>
        </div>

        {canReconcile && (
          <button
            type="button"
            disabled={running || data.suggestions.length === 0}
            data-testid="auto-reconcile-btn"
            onClick={runAutoReconcile}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {running
              ? "Conciliando..."
              : `Conciliar automáticamente (${data.suggestions.length})`}
          </button>
        )}
      </div>

      {!canReconcile && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-sm text-amber-900">
          <Lock className="w-4 h-4 text-amber-700 shrink-0" />
          Modo solo lectura: puedes revisar las coincidencias detectadas, pero solo Administradores y Analistas pueden confirmar conciliaciones.
        </div>
      )}

      {feedback && (
        <div
          data-testid="reconcile-feedback"
          className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm text-emerald-900 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {feedback}
        </div>
      )}

      {/* Summary counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Coincidencias sugeridas (≥70%)
          </p>
          <p
            data-testid="suggestions-count"
            className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-2"
          >
            {data.suggestions.length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Extractos bancarios sin cruzar
          </p>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-2">
            {data.unmatchedStatements.length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Partidas ya conciliadas
          </p>
          <p
            data-testid="matched-count"
            className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2"
          >
            {data.matchedStatements.length}
          </p>
        </div>
      </div>

      {/* Auto-match suggestions */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
          <GitCompareArrows className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Sugerencias de Conciliación Automática
          </h2>
        </div>

        {data.suggestions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No quedan coincidencias automáticas pendientes. Todo lo emparejable ya fue conciliado.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.suggestions.map((sug) => {
              const tx = txMap.get(sug.transactionId);
              const stmt = stmtMap.get(sug.statementId);
              if (!tx || !stmt) return null;

              return (
                <div
                  key={`${sug.transactionId}-${sug.statementId}`}
                  data-testid="suggestion-row"
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="grid sm:grid-cols-2 gap-4 flex-1">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                        Registro Interno · {formatDate(tx.date)}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 mt-1">
                        {tx.vendor}
                      </p>
                      <p className="text-xs text-slate-600 truncate">
                        {tx.description}
                      </p>
                      <p
                        className={cn(
                          "text-sm font-bold mt-2",
                          tx.type === "INCOME"
                            ? "text-emerald-600"
                            : "text-slate-900"
                        )}
                      >
                        {tx.type === "INCOME" ? "+" : "-"}
                        {formatCurrency(tx.amount)}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-indigo-50/40 border border-indigo-100">
                      <p className="text-[11px] uppercase tracking-wider text-indigo-500 font-semibold">
                        {stmt.bankName} · {formatDate(stmt.date)}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 mt-1">
                        {stmt.description}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        Ref: {stmt.reference ?? "—"}
                      </p>
                      <p
                        className={cn(
                          "text-sm font-bold mt-2",
                          stmt.amount >= 0
                            ? "text-emerald-600"
                            : "text-slate-900"
                        )}
                      >
                        {stmt.amount >= 0 ? "+" : "-"}
                        {formatCurrency(Math.abs(stmt.amount))}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 shrink-0">
                    <div className="text-left lg:text-right">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Confianza {sug.score}%
                      </span>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {sug.reasons.join(" · ")}
                      </p>
                    </div>
                    {canReconcile && (
                      <button
                        type="button"
                        disabled={running}
                        onClick={() =>
                          confirmMatch(tx.id, stmt.id, sug.score)
                        }
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                      >
                        Confirmar cruce
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reconciled History */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            Movimientos Conciliados Recientes
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3 font-medium">Banco / Extracto</th>
                <th className="px-6 py-3 font-medium">Movimiento Interno</th>
                <th className="px-6 py-3 font-medium">Confianza</th>
                <th className="px-6 py-3 font-medium text-right">Monto</th>
                {canReconcile && (
                  <th className="px-6 py-3 font-medium text-right">Acción</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.matchedStatements.map((stmt) => (
                <tr key={stmt.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-slate-900">
                      {stmt.description}
                    </p>
                    <p className="text-xs text-slate-500">
                      {stmt.bankName} · {formatDate(stmt.date)}
                    </p>
                  </td>
                  <td className="px-6 py-3.5 text-slate-700">
                    {stmt.matchedTransaction?.vendor ?? "—"}
                    <p className="text-xs text-slate-500">
                      {stmt.matchedTransaction?.reference ?? ""}
                    </p>
                  </td>
                  <td className="px-6 py-3.5">
                    <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {stmt.matchScore ?? 100}%
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right font-semibold">
                    {stmt.amount >= 0 ? "+" : "-"}
                    {formatCurrency(Math.abs(stmt.amount))}
                  </td>
                  {canReconcile && (
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={running}
                        onClick={() => unmatchStatement(stmt.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        Revertir
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
