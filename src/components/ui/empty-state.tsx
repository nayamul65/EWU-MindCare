import * as React from "react";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#D7E1EF] bg-[#F4F7FC]/60 px-6 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#E8F0FC] text-[#173D78]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-[#263449]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#62738C]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
