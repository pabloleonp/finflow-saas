import { describe, expect, it } from "vitest";
import { hasPermission, isValidRole } from "@/lib/rbac";

describe("RBAC Permissions", () => {
  it("validates supported roles", () => {
    expect(isValidRole("ADMIN")).toBe(true);
    expect(isValidRole("ANALYST")).toBe(true);
    expect(isValidRole("VIEWER")).toBe(true);
    expect(isValidRole("SUPERUSER")).toBe(false);
  });

  it("grants ADMIN full permissions including delete and user management", () => {
    expect(hasPermission("ADMIN", "transactions:delete")).toBe(true);
    expect(hasPermission("ADMIN", "users:manage")).toBe(true);
    expect(hasPermission("ADMIN", "reconciliation:run")).toBe(true);
  });

  it("grants ANALYST import and reconciliation but denies delete and user management", () => {
    expect(hasPermission("ANALYST", "import:run")).toBe(true);
    expect(hasPermission("ANALYST", "reconciliation:run")).toBe(true);
    expect(hasPermission("ANALYST", "transactions:delete")).toBe(false);
    expect(hasPermission("ANALYST", "users:manage")).toBe(false);
  });

  it("restricts VIEWER to read and export only", () => {
    expect(hasPermission("VIEWER", "transactions:read")).toBe(true);
    expect(hasPermission("VIEWER", "reports:export")).toBe(true);
    expect(hasPermission("VIEWER", "transactions:write")).toBe(false);
    expect(hasPermission("VIEWER", "import:run")).toBe(false);
    expect(hasPermission("VIEWER", "reconciliation:run")).toBe(false);
  });
});
