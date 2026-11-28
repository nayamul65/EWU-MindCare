import { prisma } from "@/lib/prisma";
import { AdminAppointmentsClient } from "@/components/admin/appointments-client";

export const dynamic = "force-dynamic";

export default async function AdminAppointmentsPage() {
  const counselors = await prisma.counselorProfile.findMany({
    include: { user: { select: { fullName: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <AdminAppointmentsClient
      counselors={counselors.map((c) => ({ id: c.id, name: c.user.fullName }))}
    />
  );
}
