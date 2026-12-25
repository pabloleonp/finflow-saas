import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "FinFlow SaaS — Control de Gastos y Finanzas para PyMEs",
  description:
    "Plataforma SaaS para PyMEs con importación CSV/Excel, conciliación bancaria automática, filtros avanzados, exportación PDF/Excel y control de roles.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={inter.className}>
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
