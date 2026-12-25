"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  UploadCloud,
} from "lucide-react";
import { downloadSampleCsvTemplate } from "@/lib/exporters";
import { formatDate } from "@/lib/format";
import { hasPermission, type Role } from "@/lib/rbac";

interface ImportBatch {
  id: string;
  fileName: string;
  totalRows: number;
  importedRows: number;
  skippedRows: number;
  createdAt: string;
  uploadedBy?: { name: string; email: string; role: string } | null;
}

interface UploadResult {
  importedCount: number;
  skippedDuplicates: number;
  validationErrors: { rowNumber: number; message: string }[];
}

export function ImportView({ role }: { role: Role }) {
  const canImport = hasPermission(role, "import:run");

  const [batches, setBatches] = useState<ImportBatch[]>([]);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const loadBatches = useCallback(async () => {
    const res = await fetch("/api/import");
    if (res.ok) {
      const json = await res.json();
      setBatches(json.batches ?? []);
    }
  }, []);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  async function uploadFile(file: File) {
    setError(null);
    setResult(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/import", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "No se pudo importar el archivo.");
        return;
      }
      setResult({
        importedCount: json.importedCount,
        skippedDuplicates: json.skippedDuplicates,
        validationErrors: json.validationErrors ?? [],
      });
      loadBatches();
    } catch {
      setError("Error de red al subir el archivo.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
            Importar CSV / Excel
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Carga cartolas o planillas de gastos (.csv, .xlsx, .xls) con validación automática y detección de duplicados.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadSampleCsvTemplate}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
        >
          <Download className="w-4 h-4 text-indigo-600" />
          Descargar plantilla CSV
        </button>
      </div>

      {!canImport ? (
        <div
          data-testid="import-forbidden-banner"
          className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-3"
        >
          <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-amber-900">
              Permiso restringido para tu rol (Solo Lectura)
            </h2>
            <p className="text-xs text-amber-800 mt-1">
              Los usuarios con rol Viewer pueden consultar el historial de cargas, pero solo Administradores y Analistas pueden importar archivos CSV/Excel.
            </p>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) uploadFile(file);
          }}
          className={`bg-white dark:bg-gray-900 rounded-xl border-2 border-dashed p-10 text-center transition ${
            dragOver
              ? "border-blue-500 bg-blue-50/40 dark:bg-blue-900/20"
              : "border-gray-300 dark:border-gray-700 hover:border-blue-400"
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
            <UploadCloud className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Arrastra tu archivo CSV o Excel aquí
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Columnas soportadas: <code>fecha</code>, <code>descripcion</code>,{" "}
            <code>proveedor</code>, <code>categoria</code>, <code>tipo</code>{" "}
            (INGRESO/GASTO), <code>monto</code> y <code>referencia</code>.
          </p>

          <div className="mt-5">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium cursor-pointer transition">
              <FileSpreadsheet className="w-4 h-4" />
              {uploading ? "Procesando archivo..." : "Seleccionar archivo"}
              <input
                type="file"
                data-testid="csv-file-input"
                accept=".csv,.xlsx,.xls"
                disabled={uploading}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadFile(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center gap-3 text-sm text-rose-800"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          {error}
        </div>
      )}

      {result && (
        <div
          data-testid="import-success-banner"
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Importación completada: {result.importedCount} movimientos creados
            {result.skippedDuplicates > 0 &&
              ` (${result.skippedDuplicates} duplicados omitidos)`}
          </div>
          {result.validationErrors.length > 0 && (
            <ul className="text-xs text-amber-800 list-disc pl-5 space-y-0.5">
              {result.validationErrors.map((err, i) => (
                <li key={i}>
                  Fila {err.rowNumber}: {err.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* History */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Historial de Cargas
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Trazabilidad de lotes importados por el equipo
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400 uppercase">
              <tr>
                <th className="px-6 py-3 font-medium">Archivo</th>
                <th className="px-6 py-3 font-medium">Fecha</th>
                <th className="px-6 py-3 font-medium">Subido por</th>
                <th className="px-6 py-3 font-medium text-right">Importadas</th>
                <th className="px-6 py-3 font-medium text-right">Omitidas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-slate-500 text-sm"
                  >
                    Aún no hay importaciones registradas. Sube tu primer CSV o Excel arriba.
                  </td>
                </tr>
              ) : (
                batches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {b.fileName}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {formatDate(b.createdAt)}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {b.uploadedBy?.name ?? "Sistema"}
                    </td>
                    <td className="px-6 py-3.5 text-right font-semibold text-emerald-700">
                      {b.importedRows}
                    </td>
                    <td className="px-6 py-3.5 text-right text-slate-500">
                      {b.skippedRows}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
