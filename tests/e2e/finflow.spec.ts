import { test, expect } from "@playwright/test";

test.describe("FinFlow SaaS — End-to-End Business Flows", () => {
  test("redirects unauthenticated visitors to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByRole("heading", { name: /Inicio de sesión/i })
    ).toBeVisible();
  });

  test("Admin flow: demo login, KPIs, advanced filters, CSV import, auto-reconciliation, and exports", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByTestId("demo-login-admin").click();

    // 1. Dashboard Overview KPIs
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByTestId("current-role-badge")).toHaveText(
      "Administrador"
    );
    await expect(page.getByTestId("kpi-income")).toBeVisible();
    await expect(page.getByTestId("kpi-expense")).toBeVisible();
    await expect(page.getByTestId("kpi-net")).toBeVisible();

    // 2. Transactions + Advanced Filters + Exports
    await page.getByRole("link", { name: "Transacciones" }).click();
    await expect(page).toHaveURL(/\/dashboard\/transactions/);
    await expect(page.getByTestId("transaction-row").first()).toBeVisible();

    await page.getByTestId("filter-search").fill("Amazon Web Services");
    await expect(page.getByTestId("filtered-count")).toHaveText("3");

    // Verify Excel & PDF export triggers real file downloads
    const [excelDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("export-excel-btn").click(),
    ]);
    expect(excelDownload.suggestedFilename()).toMatch(/\.xlsx$/);

    const [pdfDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("export-pdf-btn").click(),
    ]);
    expect(pdfDownload.suggestedFilename()).toMatch(/\.pdf$/);

    // 3. CSV Import
    await page.getByRole("link", { name: "Importar CSV/Excel" }).click();
    await expect(page).toHaveURL(/\/dashboard\/import/);

    const uniqueRef = `E2E-${Date.now()}`;
    const csvContent = [
      "fecha,descripcion,proveedor,categoria,tipo,monto,referencia",
      `2026-12-24,Compra licencias Playwright E2E,BrowserStack Inc,Software & SaaS,GASTO,399,${uniqueRef}`,
    ].join("\n");

    await page.getByTestId("csv-file-input").setInputFiles({
      name: "gastos-e2e.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csvContent, "utf-8"),
    });

    await expect(page.getByTestId("import-success-banner")).toContainText(
      "1 movimientos creados"
    );

    // 4. Auto-Reconciliation
    await page
      .getByRole("navigation")
      .getByRole("link", { name: /Conciliación/i })
      .click();
    await expect(page).toHaveURL(/\/dashboard\/reconciliation/);

    const suggestionsBefore = Number(
      await page.getByTestId("suggestions-count").textContent()
    );
    if (suggestionsBefore > 0) {
      await page.getByTestId("auto-reconcile-btn").click();
      await expect(page.getByTestId("reconcile-feedback")).toContainText(
        "Se conciliaron automáticamente"
      );
      await expect(page.getByTestId("suggestions-count")).toHaveText("0");
    }
  });

  test("RBAC enforcement: Viewer role is read-only in UI and blocked (403) on write APIs", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByTestId("demo-login-viewer").click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByTestId("current-role-badge")).toHaveText(
      "Solo Lectura"
    );

    // Viewer cannot see "Nuevo movimiento" button on transactions page
    await page.getByRole("link", { name: "Transacciones" }).click();
    await expect(page.getByTestId("transaction-row").first()).toBeVisible();
    await expect(page.getByTestId("new-transaction-btn")).toHaveCount(0);

    // Viewer sees restricted banner on import page
    await page.getByRole("link", { name: "Importar CSV/Excel" }).click();
    await expect(page.getByTestId("import-forbidden-banner")).toBeVisible();

    // Server-side RBAC check: POST /api/transactions must return 403
    const apiStatus = await page.evaluate(async () => {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: "2026-12-25",
          vendor: "Intento Viewer",
          description: "No autorizado",
          category: "Otros",
          type: "EXPENSE",
          amount: 100,
        }),
      });
      return res.status;
    });
    expect(apiStatus).toBe(403);
  });
});
