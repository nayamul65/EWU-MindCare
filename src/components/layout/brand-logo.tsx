import Link from "next/link";
import { HeartHandshake } from "lucide-react";

export function BrandLogo({
  href = "/",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group">
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#173D78] text-white transition-colors group-hover:bg-[#2457A6]">
        <HeartHandshake className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="font-heading text-base font-bold tracking-tight text-[#173D78]">
          EWU MindCare
        </span>
        {!compact && (
          <span className="text-[11px] font-medium text-[#62738C]">
            University Psychological Support
          </span>
        )}
      </span>
    </Link>
  );
}
