"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  avatarUrl?: string | null;
  username: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: "w-8 h-8 text-xs",
  md: "w-9 h-9 text-xs",
  lg: "w-[72px] h-[72px] text-xl",
};

export function UserAvatar({ avatarUrl, username, size = "md", className }: UserAvatarProps) {
  const initials = username.slice(0, 2).toUpperCase();
  return (
    <div
      className={cn(
        "rounded-full overflow-hidden flex items-center justify-center shrink-0 font-bold",
        sizes[size],
        avatarUrl ? "bg-gray-100" : "bg-[#93C4B1]/25 text-[#2A7A5D] border border-[#93C4B1]/40",
        className,
      )}
    >
      {avatarUrl ? (
        <Image src={avatarUrl} alt={username} width={256} height={256} className="w-full h-full object-cover" unoptimized />
      ) : (
        initials
      )}
    </div>
  );
}
