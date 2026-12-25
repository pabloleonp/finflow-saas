import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ReconciliationView } from "@/components/ReconciliationView";

export default async function ReconciliationPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <ReconciliationView role={user.role} />;
}
