"use client";

import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthInfo } from "./auth-query-provider";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  className?: string;
  size?: "sm" | "default" | "lg";
  showFallbackIfLoggedOut?: boolean;
}

export default function UserAvatar({
  className,
  size = "default",
  showFallbackIfLoggedOut = false,
}: UserAvatarProps) {
  const authData = useAuthInfo();
  const user = authData?.data?.user;

  if (authData?.isLoading) {
    return (
      <Skeleton
        className={cn(
          "rounded-full shrink-0",
          size === "sm" && "size-6",
          size === "default" && "size-8",
          size === "lg" && "size-10",
          className
        )}
      />
    );
  }

  if (user) {
    const displayName = user.name || user.username || user.email || "User";
    const initial = displayName.trim().charAt(0).toUpperCase() || "U";
    return (
      <Avatar size={size} className={className}>
        {user.image && (
          <AvatarImage
            src={user.image}
            alt={user.name || user.username || "User avatar"}
          />
        )}
        <AvatarFallback>{initial}</AvatarFallback>
      </Avatar>
    );
  }

  if (showFallbackIfLoggedOut) {
    return (
      <Avatar size={size} className={className}>
        <AvatarFallback>?</AvatarFallback>
      </Avatar>
    );
  }

  return null;
}
