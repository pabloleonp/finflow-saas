import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const CATEGORIES = [
  "Ventas SaaS",
  "Consultoría",
  "Infraestructura Cloud",
  "Nómina",
  "Marketing",
  "Software & SaaS",
  "Oficina y Operaciones",
  "Servicios Legales",
  "Viajes y Viáticos",
  "Otros",
] as const;

export const TRANSACTION_STATUS_LABELS: Record<
  string,
  { label: string; className: string }
> = {
  RECONCILED: {
    label: "Conciliado",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  PENDING: {
    label: "Pendiente",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  FLAGGED: {
    label: "Observado",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("es-CL", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  }).format(d);
}

export function formatIsoDate(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}
