import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { TeamView } from "@/components/TeamView";

export default async function TeamPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <TeamView currentUserId={user.id} role={user.role} />;
}
