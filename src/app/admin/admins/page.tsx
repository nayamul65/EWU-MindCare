import { getCurrentUser } from "@/lib/auth";
import { AdminAdminsClient } from "@/components/admin/admins-client";

export const dynamic = "force-dynamic";

export default async function AdminAdminsPage() {
  const user = await getCurrentUser();
  return <AdminAdminsClient currentUserId={user?.id ?? ""} />;
}
