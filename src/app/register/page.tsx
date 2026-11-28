import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { ROLE_HOME_ROUTES } from "@/lib/constants";
import { BrandLogo } from "@/components/layout/brand-logo";
import { RegisterForm } from "@/components/auth/register-form";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(ROLE_HOME_ROUTES[user.role]);
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F4F7FC] px-4 py-12">
      <div className="mx-auto w-full max-w-lg space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo href="/" />
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2457A6] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
        </div>

        <RegisterForm />
      </div>
    </div>
  );
}
