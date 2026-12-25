"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, Lock, User } from "lucide-react";
import type { Role } from "@/lib/rbac";

const DEMO_ACCOUNTS: { role: Role; label: string }[] = [
  { role: "ADMIN", label: "Admin" },
  { role: "ANALYST", label: "Analista" },
  { role: "VIEWER", label: "Viewer" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@finflow.cl");
  const [password, setPassword] = useState("demo1234");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(
    payload: { demoRole: Role } | { email: string; password: string }
  ) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Error al iniciar sesión");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-8 bg-gradient-to-br from-[#5b54f5] via-[#745cf2] to-[#9b5de5]">
      <div className="w-full max-w-5xl min-h-[540px] bg-white shadow-[0_24px_70px_rgba(30,20,90,0.32)] overflow-hidden grid lg:grid-cols-12">
        {/* Left Gradient Welcome Panel */}
        <div className="lg:col-span-7 relative overflow-hidden p-10 sm:p-14 flex flex-col justify-center text-white bg-gradient-to-br from-[#6a63f6] via-[#a369db] to-[#ff8e72]">
          {/* Soft glowing ambient orb */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-16 right-16 w-44 h-44 rounded-full bg-gradient-to-br from-[#ff9a76]/55 to-[#c86dd7]/10 blur-[2px]"
          />

          {/* Diagonal glowing streaks matching the reference */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-12 -left-10 w-64 h-12 -rotate-45 rounded-full bg-gradient-to-r from-[#ff9f68] via-[#ff7b89] to-transparent opacity-90"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 left-8 w-52 h-8 -rotate-45 rounded-full bg-gradient-to-r from-[#ffb26b] via-[#ff7e85] to-transparent opacity-75"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-8 left-32 w-60 h-11 -rotate-45 rounded-full bg-gradient-to-r from-[#ff9966] via-[#ff758c] to-transparent opacity-85"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-20 left-56 w-44 h-9 -rotate-45 rounded-full bg-gradient-to-r from-[#ffb56b] via-[#ff857a] to-transparent opacity-80"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 right-10 w-56 h-10 -rotate-45 rounded-full bg-gradient-to-r from-[#ff9f68] via-[#ff7c8b] to-transparent opacity-85"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-40 left-44 w-28 h-2 -rotate-45 rounded-full bg-gradient-to-r from-[#ffad66] to-transparent opacity-75"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-32 left-20 w-24 h-2 -rotate-45 rounded-full bg-gradient-to-r from-[#ff9472] to-transparent opacity-70"
          />

          {/* Brand & Copy */}
          <div className="relative z-10 max-w-md space-y-5 -mt-6">
            <div className="inline-flex items-center gap-2.5 text-white/90">
              <div className="w-8 h-8 rounded-lg bg-white/15 backdrop-blur-xs flex items-center justify-center border border-white/25">
                <BarChart3 className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm font-semibold tracking-wide">
                FinFlow SaaS
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              Bienvenido a FinFlow
            </h1>
            <p className="text-sm sm:text-[15px] text-white/85 leading-relaxed">
              Controla los gastos y finanzas de tu PyME en un solo lugar.
              Importa cartolas CSV o Excel, concilia automáticamente contra tus
              facturas y exporta reportes ejecutivos en PDF y Excel.
            </p>
          </div>
        </div>

        {/* Right Clean White Login Panel */}
        <div className="lg:col-span-5 bg-white p-8 sm:p-12 flex flex-col justify-center">
          <div className="w-full max-w-xs mx-auto space-y-7">
            <div className="text-center">
              <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-[#6d5ce7]">
                Inicio de sesión
              </h2>
            </div>

            {error && (
              <div
                role="alert"
                className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 text-center"
              >
                {error}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLogin({ email, password });
              }}
              className="space-y-4"
            >
              <div className="relative">
                <User className="w-4 h-4 text-[#7c73d8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="email"
                  type="email"
                  required
                  aria-label="Correo corporativo"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Correo corporativo"
                  className="w-full rounded-full bg-[#ebeafc] pl-11 pr-4 py-3 text-sm text-slate-800 placeholder:text-[#8b84c7] focus:outline-none focus:ring-2 focus:ring-[#7a64f2] transition"
                />
              </div>

              <div className="relative">
                <Lock className="w-4 h-4 text-[#7c73d8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  type="password"
                  required
                  aria-label="Contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Contraseña"
                  className="w-full rounded-full bg-[#ebeafc] pl-11 pr-4 py-3 text-sm text-slate-800 placeholder:text-[#8b84c7] focus:outline-none focus:ring-2 focus:ring-[#7a64f2] transition"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 px-1 pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-500">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="w-3.5 h-3.5 rounded accent-[#6d5ce7] cursor-pointer"
                  />
                  Recordarme
                </label>
                <span className="text-[11px] text-slate-400">
                  Clave demo: demo1234
                </span>
              </div>

              <div className="pt-3 flex justify-center">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-11 py-2.5 rounded-full text-xs font-bold uppercase tracking-[0.14em] text-white bg-gradient-to-r from-[#e667af] via-[#a362ea] to-[#6964f5] shadow-md shadow-indigo-500/25 hover:opacity-95 active:scale-[0.99] transition disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Entrando..." : "Ingresar"}
                </button>
              </div>
            </form>

            {/* Compact 1-click Demo Role Pills */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <p className="text-[11px] text-center uppercase tracking-wider text-slate-400 font-medium">
                Acceso demo en 1 clic
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={loading}
                    data-testid={`demo-login-${acc.role.toLowerCase()}`}
                    onClick={() => handleLogin({ demoRole: acc.role })}
                    className="py-1.5 px-2 rounded-full text-[11px] font-semibold text-[#6d5ce7] bg-[#f3f2fe] hover:bg-[#e5e3fc] transition disabled:opacity-50 cursor-pointer"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
