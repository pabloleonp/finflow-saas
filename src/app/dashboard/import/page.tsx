import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ImportView } from "@/components/ImportView";

export default async function ImportPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <ImportView role={user.role} />;
}
