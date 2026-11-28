import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "text" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#173D78] text-[#FFFFFF] hover:bg-[#2457A6] active:bg-[#173D78] border border-transparent",
  secondary:
    "bg-[#E8F0FC] text-[#173D78] hover:bg-[#D8E5F8] active:bg-[#E8F0FC] border border-transparent",
  outline:
    "bg-[#FFFFFF] text-[#173D78] border border-[#2457A6] hover:bg-[#E8F0FC] active:bg-[#D8E5F8]",
  text:
    "bg-transparent text-[#2457A6] hover:bg-[#E8F0FC] active:bg-[#D8E5F8] border border-transparent",
  danger:
    "bg-[#FFFFFF] text-[#991B1B] border border-[#FCA5A5] hover:bg-[#FEE2E2]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs gap-1.5",
  md: "px-4 py-2.5 text-sm gap-2",
  lg: "px-5 py-3 text-sm sm:text-base gap-2",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center rounded-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457A6] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-55",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
