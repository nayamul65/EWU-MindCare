import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { CounselorProfileClient } from "@/components/counselor/profile-client";

export const dynamic = "force-dynamic";

export default async function CounselorProfilePage() {
  const user = await getCurrentUser();
  if (!user || !user.counselorProfile) redirect("/login");

  return (
    <CounselorProfileClient
      initialData={{
        fullName: user.fullName,
        email: user.email,
        title: user.counselorProfile.title,
        specialization: user.counselorProfile.specialization,
        bio: user.counselorProfile.bio,
        qualifications: user.counselorProfile.qualifications ?? "",
        languages: user.counselorProfile.languages,
        yearsExperience: user.counselorProfile.yearsExperience,
        officeLocation: user.counselorProfile.officeLocation ?? "",
        avatarUrl: user.counselorProfile.avatarUrl ?? "/avatars/counselor-farhana.svg",
        isAcceptingNew: user.counselorProfile.isAcceptingNew,
      }}
    />
  );
}
