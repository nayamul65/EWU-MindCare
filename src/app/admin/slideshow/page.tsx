import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ROLES, ROLE_HOME_ROUTES } from "@/lib/constants";
import { AdminSlideshowClient, type HeroSlideItem } from "@/components/admin/admin-slideshow-client";

export const dynamic = "force-dynamic";

export default async function AdminSlideshowPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/admin/slideshow");
  }
  if (user.role !== ROLES.ADMIN) {
    redirect(ROLE_HOME_ROUTES[user.role]);
  }

  const dbSlides = await prisma.heroSlide.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
  });

  const slides: HeroSlideItem[] = dbSlides.map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    imageUrl: s.imageUrl,
    altText: s.altText,
    buttonText: s.buttonText,
    buttonUrl: s.buttonUrl,
    secondaryButtonText: s.secondaryButtonText,
    secondaryButtonUrl: s.secondaryButtonUrl,
    displayOrder: s.displayOrder,
    isActive: s.isActive,
    publishStart: s.publishStart?.toISOString() ?? null,
    publishEnd: s.publishEnd?.toISOString() ?? null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  }));

  return <AdminSlideshowClient initialSlides={slides} />;
}
