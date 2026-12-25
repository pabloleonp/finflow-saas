import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatCurrency, formatDate, TRANSACTION_STATUS_LABELS } from "./format";

export interface ExportableTransaction {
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

export function exportTransactionsToExcel(
  transactions: ExportableTransaction[],
  filename = `finflow-reporte-${new Date().toISOString().slice(0, 10)}.xlsx`
) {
  const income = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((acc, t) => acc + t.amount, 0);
  const expense = transactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((acc, t) => acc + t.amount, 0);
  const reconciledCount = transactions.filter(
    (t) => t.status === "RECONCILED"
  ).length;

  const summaryRows = [
    { Métrica: "Generado el", Valor: new Date().toLocaleString("es-CL") },
    { Métrica: "Total de movimientos", Valor: transactions.length },
    { Métrica: "Total ingresos (USD)", Valor: income },
    { Métrica: "Total gastos (USD)", Valor: expense },
    { Métrica: "Balance neto (USD)", Valor: income - expense },
    {
      Métrica: "Tasa de conciliación",
      Valor:
        transactions.length > 0
          ? `${Math.round((reconciledCount / transactions.length) * 100)}%`
          : "0%",
    },
  ];

  const detailRows = transactions.map((t) => ({
    Fecha: t.date.slice(0, 10),
    Descripción: t.description,
    Proveedor: t.vendor,
    Categoría: t.category,
    Tipo: t.type === "INCOME" ? "Ingreso" : "Gasto",
    "Monto (USD)": t.type === "INCOME" ? t.amount : -t.amount,
    Referencia: t.reference ?? "",
    Estado: TRANSACTION_STATUS_LABELS[t.status]?.label ?? t.status,
  }));

  const workbook = XLSX.utils.book_new();
  const detailSheet = XLSX.utils.json_to_sheet(detailRows);
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);

  XLSX.utils.book_append_sheet(workbook, summarySheet, "Resumen KPI");
  XLSX.utils.book_append_sheet(workbook, detailSheet, "Movimientos");
  XLSX.writeFile(workbook, filename);
}

export function exportTransactionsToPdf(
  transactions: ExportableTransaction[],
  subtitle = "Reporte Financiero Consolidado",
  filename = `finflow-reporte-${new Date().toISOString().slice(0, 10)}.pdf`
) {
  const doc = new jsPDF({ orientation: "landscape" });

  const income = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((acc, t) => acc + t.amount, 0);
  const expense = transactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((acc, t) => acc + t.amount, 0);
  const net = income - expense;

  // Header banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 297, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text("FinFlow SaaS — Control Financiero PyME", 14, 14);
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${subtitle}  |  Emitido: ${new Date().toLocaleDateString("es-CL")}`,
    14,
    22
  );

  // KPI summary row
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.text(`Ingresos: ${formatCurrency(income)}`, 14, 38);
  doc.text(`Gastos: ${formatCurrency(expense)}`, 95, 38);
  doc.text(`Balance Neto: ${formatCurrency(net)}`, 175, 38);
  doc.text(`Registros: ${transactions.length}`, 250, 38);

  autoTable(doc, {
    startY: 44,
    head: [
      [
        "Fecha",
        "Proveedor",
        "Descripción",
        "Categoría",
        "Tipo",
        "Referencia",
        "Estado",
        "Monto",
      ],
    ],
    body: transactions.map((t) => [
      formatDate(t.date),
      t.vendor,
      t.description,
      t.category,
      t.type === "INCOME" ? "Ingreso" : "Gasto",
      t.reference ?? "—",
      TRANSACTION_STATUS_LABELS[t.status]?.label ?? t.status,
      `${t.type === "INCOME" ? "+" : "-"}${formatCurrency(t.amount)}`,
    ]),
    styles: {
      fontSize: 8.5,
      cellPadding: 3,
    },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      7: { halign: "right", fontStyle: "bold" },
    },
  });

  doc.save(filename);
}

export function downloadSampleCsvTemplate() {
  const sampleRows = [
    {
      fecha: "2026-12-21",
      descripcion: "Pago suscripción mensual cliente Andes Tech",
      proveedor: "Andes Tech SpA",
      categoria: "Ventas SaaS",
      tipo: "INGRESO",
      monto: 4200,
      referencia: "FAC-1120",
    },
    {
      fecha: "2026-12-22",
      descripcion: "Compra monitores oficina ingeniería",
      proveedor: "PC Factory Empresas",
      categoria: "Oficina y Operaciones",
      tipo: "GASTO",
      monto: 1350,
      referencia: "BOL-90812",
    },
    {
      fecha: "2026-12-23",
      descripcion: "Campaña pauta LinkedIn Q4",
      proveedor: "LinkedIn Ads",
      categoria: "Marketing",
      tipo: "GASTO",
      monto: 980,
      referencia: "MKT-202612",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "plantilla-finflow.csv";
  a.click();
  URL.revokeObjectURL(url);
}
