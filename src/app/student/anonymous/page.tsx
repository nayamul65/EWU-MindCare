import { prisma } from "@/lib/prisma";
import { AnonymousClient } from "@/components/student/anonymous-client";

export const dynamic = "force-dynamic";

export default async function StudentAnonymousPage() {
  const counselors = await prisma.counselorProfile.findMany({
    where: { user: { isActive: true }, isAcceptingNew: true },
    include: { user: { select: { fullName: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <AnonymousClient
      counselors={counselors.map((c) => ({
        id: c.id,
        fullName: c.user.fullName,
        specialization: c.specialization,
      }))}
    />
  );
}
