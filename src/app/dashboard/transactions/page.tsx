import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { TransactionsView } from "@/components/TransactionsView";

export default async function TransactionsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <TransactionsView role={user.role} />;
}
