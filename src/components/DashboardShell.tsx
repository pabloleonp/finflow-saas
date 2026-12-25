"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Bell,
  ChevronDown,
  ChevronsRight,
  FileSpreadsheet,
  GitCompareArrows,
  Home,
  LogOut,
  Menu,
  Moon,
  Sun,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { ROLE_META, type Role } from "@/lib/rbac";
import { cn } from "@/lib/format";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: Home, badge: null as string | null },
  {
    href: "/dashboard/transactions",
    label: "Transacciones",
    icon: ArrowLeftRight,
    badge: null as string | null,
  },
  {
    href: "/dashboard/import",
    label: "Importar CSV/Excel",
    icon: FileSpreadsheet,
    badge: null as string | null,
  },
  {
    href: "/dashboard/reconciliation",
    label: "Conciliación",
    icon: GitCompareArrows,
    badge: "5",
  },
  {
    href: "/dashboard/team",
    label: "Equipo y Roles",
    icon: Users,
    badge: "3",
  },
];

export function DashboardShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [switching, setSwitching] = useState(false);

  const roleMeta = ROLE_META[user.role];

  useEffect(() => {
    const saved = window.localStorage.getItem("finflow-theme");
    if (saved === "dark") {
      setIsDark(true);
      document.documentElement.classList.add("dark");
    } else {
      setIsDark(false);
      document.documentElement.classList.remove("dark");
    }
  }, []);

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      window.localStorage.setItem("finflow-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      window.localStorage.setItem("finflow-theme", "light");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleQuickSwitchRole(role: Role) {
    if (role === user.role) return;
    setSwitching(true);
    try {
      await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoRole: role }),
      });
      router.refresh();
      window.location.reload();
    } finally {
      setSwitching(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors duration-200">
      {/* Collapsible Desktop Sidebar */}
      <nav
        aria-label="Navegación principal"
        className={cn(
          "hidden md:block sticky top-0 h-screen shrink-0 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-2 shadow-sm transition-all duration-300 ease-in-out relative",
          open ? "w-64" : "w-16"
        )}
      >
        {/* Top Brand / Workspace Section */}
        <div className="mb-6 border-b border-gray-200 dark:border-gray-800 pb-4">
          <div className="flex cursor-pointer items-center justify-between rounded-md p-2 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800">
            <div className="flex items-center gap-3 min-w-0">
              <div className="grid size-10 shrink-0 place-content-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 shadow-sm">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="text-white"
                >
                  <path
                    d="M5 14L10 6H19L14 14H5Z"
                    fill="currentColor"
                    fillOpacity="0.95"
                  />
                  <path
                    d="M5 18L10 10H19L14 18H5Z"
                    fill="currentColor"
                    fillOpacity="0.55"
                  />
                </svg>
              </div>
              {open && (
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                    FinFlow SaaS
                  </span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">
                    Plan PyME Pro
                  </span>
                </div>
              )}
            </div>
            {open && (
              <ChevronDown className="h-4 w-4 text-gray-400 dark:text-gray-500 shrink-0" />
            )}
          </div>
        </div>

        {/* Primary Nav Items */}
        <div className="space-y-1 mb-8">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={!open ? item.label : undefined}
                className={cn(
                  "relative flex h-11 w-full items-center rounded-md transition-all duration-200",
                  active
                    ? "bg-blue-50 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 shadow-2xs border-l-2 border-blue-500"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200"
                )}
              >
                <div className="grid h-full w-12 shrink-0 place-content-center">
                  <item.icon className="h-4 w-4" />
                </div>
                {open && (
                  <span className="text-sm font-medium truncate pr-8">
                    {item.label}
                  </span>
                )}
                {open && item.badge && (
                  <span className="absolute right-3 flex h-5 min-w-5 px-1 items-center justify-center rounded-full bg-blue-500 dark:bg-blue-600 text-xs text-white font-medium">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Account & Demo Switcher Section (Expanded only) */}
        {open && (
          <div className="border-t border-gray-200 dark:border-gray-800 pt-4 space-y-2 px-1">
            <div className="px-2 py-1 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Cuenta
            </div>

            <div className="px-2 py-1">
              <label
                htmlFor="demo-role-select"
                className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1"
              >
                Perfil demo activo
              </label>
              <select
                id="demo-role-select"
                aria-label="Cambiar rol demo"
                disabled={switching}
                value={user.role}
                onChange={(e) => handleQuickSwitchRole(e.target.value as Role)}
                className="w-full rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-xs text-gray-800 dark:text-gray-200 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ADMIN">Admin — Camila Morales</option>
                <option value="ANALYST">Analista — Diego Soto</option>
                <option value="VIEWER">Viewer — Valentina Rojas</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex h-10 w-full items-center rounded-md text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200 transition-colors cursor-pointer"
            >
              <div className="grid h-full w-10 place-content-center">
                <LogOut className="h-4 w-4" />
              </div>
              <span className="text-sm font-medium">Cerrar sesión</span>
            </button>
          </div>
        )}

        {/* Bottom Collapse/Expand Button */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? "Ocultar barra lateral" : "Expandir barra lateral"}
          className="absolute bottom-0 left-0 right-0 border-t border-gray-200 dark:border-gray-800 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
        >
          <div className="flex items-center p-3">
            <div className="grid size-10 place-content-center">
              <ChevronsRight
                className={cn(
                  "h-4 w-4 transition-transform duration-300 text-gray-500 dark:text-gray-400",
                  open && "rotate-180"
                )}
              />
            </div>
            {open && (
              <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                Ocultar
              </span>
            )}
          </div>
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-xs bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col z-10 p-3">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-200 dark:border-gray-800">
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                FinFlow SaaS
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium",
                      active
                        ? "bg-blue-50 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 border-l-2 border-blue-500"
                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                    )}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-4 flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
            >
              <LogOut className="w-4 h-4" />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-auto">
        <div className="p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {/* Top Utility Bar matching reference */}
          <header className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200/70 dark:border-gray-800/80">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="md:hidden p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400"
                aria-label="Abrir menú"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Andes Cloud SpA · PyME
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {user.name}
                  </span>
                  <span
                    data-testid="current-role-badge"
                    className={cn(
                      "text-[11px] font-medium px-2 py-0.5 rounded-full border",
                      roleMeta.badgeClass
                    )}
                  >
                    {roleMeta.label}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/dashboard/reconciliation"
                title="Movimientos pendientes de conciliación"
                className="relative p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full" />
              </Link>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100 transition-colors cursor-pointer"
              >
                {isDark ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>

              <Link
                href="/dashboard/team"
                title={user.email}
                className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
              >
                <UserIcon className="h-5 w-5" />
              </Link>
            </div>
          </header>

          <main>{children}</main>
        </div>
      </div>
    </div>
  );
}
