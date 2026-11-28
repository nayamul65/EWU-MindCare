import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "navy" | "success" | "warning" | "danger";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-[#F4F7FC] text-[#62738C] border-[#D7E1EF]",
  navy: "bg-[#E8F0FC] text-[#173D78] border-[#D7E1EF]",
  success: "bg-[#ECFDF5] text-[#166534] border-[#BBF7D0]",
  warning: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
  danger: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[8px] border px-2.5 py-0.5 text-xs font-medium",
        toneClasses[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function getStatusBadgeTone(status: string): BadgeTone {
  switch (status) {
    case "CONFIRMED":
    case "ACCEPTED":
    case "COMPLETED":
    case "ACTIVE":
      return "success";
    case "PENDING":
    case "IN_REVIEW":
    case "RESCHEDULE_REQUESTED":
    case "MODERATE":
      return "warning";
    case "CANCELLED":
    case "REJECTED":
    case "INACTIVE":
    case "PRIORITY":
      return "danger";
    default:
      return "navy";
  }
}

export function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
