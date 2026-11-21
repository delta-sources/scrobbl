import { CheckCircle } from "reicon-react";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  label: string;
  icon?: boolean;
  className?: string;
}

export function StatusBadge({ label, icon = true, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "bg-[#93C4B1]/25 text-[#2A7A5D] border border-[#93C4B1]/40 px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5",
        className,
      )}
    >
      {icon ? <CheckCircle weight="Filled" className="w-3.5 h-3.5" /> : null}
      {label}
    </span>
  );
}
