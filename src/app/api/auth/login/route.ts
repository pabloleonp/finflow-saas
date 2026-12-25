import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { isValidRole, ROLE_PERMISSIONS } from "@/lib/rbac";

const loginSchema = z.union([
  z.object({
    demoRole: z.enum(["ADMIN", "ANALYST", "VIEWER"]),
  }),
  z.object({
    email: z.string().email("Correo inválido"),
    password: z.string().min(4, "Contraseña requerida"),
  }),
]);

const DEMO_EMAILS: Record<"ADMIN" | "ANALYST" | "VIEWER", string> = {
  ADMIN: "admin@finflow.cl",
  ANALYST: "analista@finflow.cl",
  VIEWER: "viewer@finflow.cl",
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Credenciales inválidas. Revisa los datos ingresados." },
        { status: 400 }
      );
    }

    let user;

    if ("demoRole" in parsed.data) {
      user = await prisma.user.findUnique({
        where: { email: DEMO_EMAILS[parsed.data.demoRole] },
      });
    } else {
      const candidate = await prisma.user.findUnique({
        where: { email: parsed.data.email.toLowerCase().trim() },
      });
      if (candidate) {
        const valid = await bcrypt.compare(
          parsed.data.password,
          candidate.passwordHash
        );
        if (valid) user = candidate;
      }
    }

    if (!user || !isValidRole(user.role)) {
      return NextResponse.json(
        { error: "Email o contraseña incorrectos." },
        { status: 401 }
      );
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
    };

    await setSessionCookie(sessionUser);

    return NextResponse.json({
      user: sessionUser,
      permissions: ROLE_PERMISSIONS[sessionUser.role],
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Error interno al iniciar sesión." },
      { status: 500 }
    );
  }
}
