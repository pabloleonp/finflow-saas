"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Shield, X } from "lucide-react";
import { cn } from "@/lib/format";
import {
  hasPermission,
  ROLE_META,
  ROLE_PERMISSIONS,
  type Permission,
  type Role,
} from "@/lib/rbac";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
}

const PERMISSION_LABELS: { key: Permission; label: string }[] = [
  { key: "transactions:read", label: "Ver dashboard y filtrar transacciones" },
  { key: "reports:export", label: "Exportar reportes a PDF y Excel" },
  { key: "transactions:write", label: "Crear y editar movimientos" },
  { key: "import:run", label: "Importar archivos CSV / Excel" },
  { key: "reconciliation:run", label: "Ejecutar conciliación automática y manual" },
  { key: "transactions:delete", label: "Eliminar movimientos" },
  { key: "users:manage", label: "Administrar usuarios y roles" },
];

export function TeamView({
  currentUserId,
  role,
}: {
  currentUserId: string;
  role: Role;
}) {
  const canManage = hasPermission(role, "users:manage");
  const [users, setUsers] = useState<TeamMember[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    const res = await fetch("/api/users");
    if (res.ok) {
      const json = await res.json();
      setUsers(json.users ?? []);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleRoleChange(userId: string, newRole: Role) {
    setMessage(null);
    setError(null);
    const res = await fetch(`/api/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "No se pudo actualizar el rol.");
      return;
    }
    setMessage(`Rol actualizado a ${ROLE_META[newRole].label}.`);
    loadUsers();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
          Equipo y Control de Roles (RBAC)
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Permisos validados tanto en interfaz como en cada endpoint de la API.
        </p>
      </div>

      {message && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Miembros de Andes Cloud SpA
          </h2>
          {!canManage && (
            <span className="text-xs text-slate-500">
              Solo Administradores pueden modificar roles
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3 font-medium">Usuario</th>
                <th className="px-6 py-3 font-medium">Área</th>
                <th className="px-6 py-3 font-medium">Rol asignado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const meta = ROLE_META[u.role];
                const isSelf = u.id === currentUserId;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-slate-900">
                        {u.name}{" "}
                        {isSelf && (
                          <span className="text-xs text-indigo-600 font-normal">
                            (Tú)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{u.department}</td>
                    <td className="px-6 py-3.5">
                      {canManage && !isSelf ? (
                        <select
                          aria-label={`Rol de ${u.name}`}
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(u.id, e.target.value as Role)
                          }
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="ADMIN">Administrador</option>
                          <option value="ANALYST">Analista Financiero</option>
                          <option value="VIEWER">Solo Lectura</option>
                        </select>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex px-2.5 py-1 rounded-full text-xs font-medium border",
                            meta.badgeClass
                          )}
                        >
                          {meta.label}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* RBAC Matrix */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Matriz de Permisos por Rol
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3 font-medium">Capacidad</th>
                <th className="px-6 py-3 font-medium text-center">
                  Administrador
                </th>
                <th className="px-6 py-3 font-medium text-center">Analista</th>
                <th className="px-6 py-3 font-medium text-center">
                  Solo Lectura
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PERMISSION_LABELS.map((perm) => (
                <tr key={perm.key}>
                  <td className="px-6 py-3 text-slate-700">{perm.label}</td>
                  {(["ADMIN", "ANALYST", "VIEWER"] as Role[]).map((r) => {
                    const allowed = ROLE_PERMISSIONS[r].includes(perm.key);
                    return (
                      <td key={r} className="px-6 py-3 text-center">
                        {allowed ? (
                          <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                        ) : (
                          <X className="w-4 h-4 text-slate-300 mx-auto" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
