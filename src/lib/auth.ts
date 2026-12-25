import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { hasPermission, isValidRole, type Permission, type Role } from "./rbac";

export const SESSION_COOKIE_NAME = "finflow_session";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "finflow-dev-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    department: user.department,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.role !== "string" ||
      !isValidRole(payload.role)
    ) {
      return null;
    }
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
      department:
        typeof payload.department === "string" ? payload.department : "Finanzas",
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const parsed = await verifySessionToken(token);
  if (!parsed) return null;

  // Always read latest role from DB so role changes take effect immediately
  const dbUser = await prisma.user.findUnique({
    where: { id: parsed.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      department: true,
    },
  });

  if (!dbUser || !isValidRole(dbUser.role)) return null;

  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    role: dbUser.role,
    department: dbUser.department,
  };
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const token = await createSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function requireApiAuth(permission?: Permission): Promise<
  | { user: SessionUser; error: null }
  | { user: null; error: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json(
        { error: "No autenticado. Inicia sesión para continuar." },
        { status: 401 }
      ),
    };
  }

  if (permission && !hasPermission(user.role, permission)) {
    return {
      user: null,
      error: NextResponse.json(
        {
          error: `Permiso denegado. Tu rol (${user.role}) no tiene acceso a esta acción.`,
        },
        { status: 403 }
      ),
    };
  }

  return { user, error: null };
}
