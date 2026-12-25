# FinFlow SaaS — Control de Gastos y Finanzas para PyMEs

[![CI — Lint, Typecheck, Unit & E2E Tests](https://github.com/pabloleonp/finflow-saas/actions/workflows/ci.yml/badge.svg)](https://github.com/pabloleonp/finflow-saas/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-15_App_Router-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?logo=playwright&logoColor=white)

Aplicación web Full-Stack SaaS diseñada para el control financiero de PyMEs: **importación masiva de CSV/Excel**, **motor de conciliación bancaria automática**, **filtros avanzados**, **exportación a PDF y Excel**, **control de acceso por roles (RBAC)**, **sidebar colapsable con modo claro/oscuro** y pipeline **CI/CD en GitHub Actions** con lint, typecheck, tests unitarios (Vitest) y tests E2E (Playwright).

---

## Capturas de Pantalla

### Inicio de sesión (con acceso demo en 1 clic por rol)
![Login FinFlow SaaS](docs/screenshots/01-login.png)

### Dashboard Ejecutivo — Modo Oscuro (Sidebar colapsable + KPIs + Métricas Rápidas)
![Dashboard Modo Oscuro](docs/screenshots/03-dashboard-dark.png)

### Dashboard Ejecutivo — Modo Claro
![Dashboard Modo Claro](docs/screenshots/02-dashboard-light.png)

### Transacciones con Filtros Avanzados y Exportación a PDF / Excel
![Transacciones y Filtros](docs/screenshots/04-transactions.png)

### Motor de Conciliación Bancaria Automática
![Conciliación Automática](docs/screenshots/05-reconciliation.png)

---

## Stack Tecnológico

- **Framework:** Next.js 15 (App Router + Route Handlers + Middleware)
- **Lenguaje:** TypeScript (modo estricto)
- **Estilos:** Tailwind CSS v4 + Lucide Icons
- **Gráficos:** Recharts (flujo de caja mensual y gastos por categoría)
- **Base de datos & ORM:** Prisma 6 + SQLite local (fácilmente portable a PostgreSQL/Neon/Supabase cambiando 1 línea en `prisma/schema.prisma`)
- **Autenticación & RBAC:** Sesiones JWT firmadas con `jose` en cookies `HttpOnly` + contraseñas con `bcryptjs`
- **Importación & Exportación:** SheetJS (`xlsx`) para CSV/Excel + `jspdf` & `jspdf-autotable` para reportes PDF
- **Validación:** Zod
- **Testing & CI/CD:** Vitest (unitarios) + Playwright (E2E) + GitHub Actions (`.github/workflows/ci.yml`)

---

## Funcionalidades Principales

1. **Dashboard Ejecutivo (`/dashboard`)**
   - KPIs en tiempo real: Ingresos totales, Gastos totales, Balance neto y Tasa de conciliación (%).
   - Gráficos interactivos de flujo de caja mensual y distribución de gastos por categoría.
   - Alertas de movimientos pendientes y extractos bancarios listos para cruzar.

2. **Transacciones con Filtros Avanzados y Exportación (`/dashboard/transactions`)**
   - Búsqueda por texto (proveedor, glosa, referencia o categoría), tipo (Ingreso/Gasto), categoría, estado (Conciliado/Pendiente/Observado), rango de fechas y rango de montos.
   - **Exportación a Excel (`.xlsx`)** con hoja de resumen KPI + detalle filtrado.
   - **Exportación a PDF (`.pdf`)** con encabezado corporativo, métricas y tabla formateada.
   - Creación y eliminación de movimientos protegidas por rol.

3. **Carga de CSV y Excel (`/dashboard/import`)**
   - Drag & drop de archivos `.csv`, `.xlsx` y `.xls`.
   - Normalización de encabezados en español/inglés, validación por fila con Zod y detección de duplicados.
   - Descarga directa de plantilla CSV de ejemplo e historial de lotes importados.

4. **Conciliación Bancaria Automática (`/dashboard/reconciliation`)**
   - Motor heurístico (`src/lib/reconciliation.ts`) que empareja movimientos internos contra extractos bancarios evaluando signo/dirección, monto exacto (o tolerancia del 1%), ventana de fechas (±7 días), coincidencia de referencia y similitud de tokens en proveedor/glosa.
   - Conciliación automática en 1 clic, confirmación individual y reversión de cruces.

5. **Control de Acceso por Roles (`/dashboard/team`)**
   - Validación en UI y en cada endpoint de la API (`401` / `403`):
     - **Admin (`admin@finflow.cl`):** acceso total, eliminación de registros y gestión de roles.
     - **Analista (`analista@finflow.cl`):** importa archivos, concilia y edita movimientos (sin eliminar ni gestionar roles).
     - **Solo Lectura (`viewer@finflow.cl`):** consulta dashboard, filtra y exporta PDF/Excel.
   - Acceso demo en **1 clic** desde `/login` y selector rápido de perfil en el sidebar.

---

## Instalación y Uso Local

```bash
# 1. Instalar dependencias
npm install

# 2. Copiar variables de entorno
cp .env.example .env

# 3. Generar Prisma Client, crear base de datos SQLite y cargar datos demo
npm run db:setup

# 4. Iniciar servidor de desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) e inicia sesión con cualquier perfil demo en un clic (contraseña común: `demo1234`).

---

## Scripts de Calidad y Testing

```bash
npm run lint        # ESLint (Next.js Core Web Vitals + TypeScript)
npm run typecheck   # TypeScript strict check (tsc --noEmit)
npm run test        # Tests unitarios con Vitest (conciliación, parser CSV/Excel, RBAC)
npm run build       # Build de producción de Next.js
npm run test:e2e    # Tests End-to-End con Playwright (flujos completos + RBAC)
```

---

## Estructura del Proyecto

```text
finflow-saas/
├── .github/workflows/ci.yml      # Pipeline CI: lint + typecheck + unit + build + E2E
├── prisma/
│   ├── schema.prisma             # Modelos User, Transaction, BankStatement, ImportBatch
│   └── seed.ts                   # Dataset realista de 6 meses para PyME + extractos
├── src/
│   ├── app/
│   │   ├── api/                  # Route Handlers (auth, transactions, import, reconciliation, users)
│   │   ├── dashboard/            # Páginas protegidas (Resumen, Transacciones, Importar, Conciliación, Equipo)
│   │   └── login/                # Login con acceso demo 1-clic
│   ├── components/               # Componentes cliente del SaaS
│   ├── lib/                      # Auth, RBAC, motor de conciliación, parser CSV/Excel, exportadores PDF/Excel
│   └── middleware.ts             # Protección de rutas /dashboard/*
└── tests/
    ├── unit/                     # Vitest (reconciliation, import-parser, rbac)
    └── e2e/                      # Playwright (flujos de negocio + RBAC)
```

---

## Autor

**Pablo Ignacio León Ponce** — Licencia MIT
