import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ROLE_PERMISSIONS } from "@/lib/rbac";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null, permissions: [] }, { status: 401 });
  }
  return NextResponse.json({
    user,
    permissions: ROLE_PERMISSIONS[user.role],
  });
}
