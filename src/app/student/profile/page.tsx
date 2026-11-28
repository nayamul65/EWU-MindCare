import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { StudentProfileClient } from "@/components/student/profile-client";

export const dynamic = "force-dynamic";

export default async function StudentProfilePage() {
  const user = await getCurrentUser();
  if (!user || !user.studentProfile) redirect("/login");

  return (
    <StudentProfileClient
      initialData={{
        fullName: user.fullName,
        email: user.email,
        studentIdNumber: user.studentProfile.studentIdNumber,
        department: user.studentProfile.department ?? "",
        semester: user.studentProfile.semester ?? "",
        phone: user.studentProfile.phone ?? "",
        emergencyContactName: user.studentProfile.emergencyContactName ?? "",
        emergencyContactRelation: user.studentProfile.emergencyContactRelation ?? "",
        preferredLanguage: user.studentProfile.preferredLanguage,
        emailNotifications: user.studentProfile.emailNotifications,
      }}
    />
  );
}
