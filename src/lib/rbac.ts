export type Role = "ADMIN" | "ANALYST" | "VIEWER";

export type Permission =
  | "transactions:read"
  | "transactions:write"
  | "transactions:delete"
  | "import:run"
  | "reconciliation:run"
  | "reports:export"
  | "users:manage";

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  ADMIN: [
    "transactions:read",
    "transactions:write",
    "transactions:delete",
    "import:run",
    "reconciliation:run",
    "reports:export",
    "users:manage",
  ],
  ANALYST: [
    "transactions:read",
    "transactions:write",
    "import:run",
    "reconciliation:run",
    "reports:export",
  ],
  VIEWER: ["transactions:read", "reports:export"],
};

export const ROLE_META: Record<
  Role,
  { label: string; shortDesc: string; badgeClass: string }
> = {
  ADMIN: {
    label: "Administrador",
    shortDesc: "Control total: importa, concilia, elimina y gestiona roles.",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  ANALYST: {
    label: "Analista Financiero",
    shortDesc: "Importa CSV/Excel, concilia y edita movimientos sin eliminar.",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  VIEWER: {
    label: "Solo Lectura",
    shortDesc: "Consulta KPIs, filtra movimientos y exporta reportes PDF/Excel.",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export function isValidRole(value: string): value is Role {
  return value === "ADMIN" || value === "ANALYST" || value === "VIEWER";
}

export function hasPermission(role: string | undefined | null, permission: Permission): boolean {
  if (!role || !isValidRole(role)) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}
