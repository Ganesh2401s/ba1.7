"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDownIcon,
  LogOutIcon,
  LogInIcon,
  UserPlusIcon,
  LayoutDashboardIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { useAuthInfo } from "./auth-query-provider";
import UserAvatar from "./user-avatar";
import { toast } from "@/components/ui/toast";

export default function NavbarAuthActions() {
  const auth = useAuthInfo();
  const router = useRouter();
  const queryClient = useQueryClient();

  const user = auth?.data?.user;
  const session = auth?.data?.session;

  const signOutMutation = useMutation({
    mutationFn: async () => {
      await authClient.signOut();
    },
    onError: (error) => {
      toast.add({
        title: "Sign out failed",
        description: error.message || "Please try again.",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["betterAuth"] });
      router.push("/sign-in");
    },
  });

  if (auth?.isLoading) {
    return <div className="bg-muted/60 h-9 w-28 animate-pulse rounded-2xl" />;
  }

  if (!session || !user) {
    return (
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/sign-in")}
          className="font-medium"
        >
          <LogInIcon data-icon="inline-start" />
          Sign In
        </Button>
        <Button
          size="sm"
          onClick={() => router.push("/sign-up")}
          className="font-medium"
        >
          <UserPlusIcon data-icon="inline-start" />
          <span className="hidden sm:inline">Get Started</span>
          <span className="sm:hidden">Sign Up</span>
        </Button>
      </div>
    );
  }

  const displayName = user.name || user.username || "Account";
  const userRole = (user as { role?: string }).role;
  const isAdmin = userRole === "admin";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex cursor-pointer items-center gap-2 rounded-2xl border border-border/60 bg-background/50 px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-accent/40 hover:border-border focus:outline-none focus:ring-2 focus:ring-ring/30 select-none"
      >
        <UserAvatar size="sm" />
        <span className="max-w-[120px] truncate text-xs font-semibold sm:text-sm">
          {displayName}
        </span>
        <ChevronDownIcon className="size-3.5 text-muted-foreground transition-transform duration-200" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56 p-1.5 shadow-xl">
        <div className="flex flex-col gap-1 px-2 py-1.5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold leading-none text-foreground truncate">
              {user.name || user.username}
            </p>
            {isAdmin && (
              <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                Admin
              </span>
            )}
          </div>
          <p className="text-xs leading-none text-muted-foreground truncate">
            {user.email}
          </p>
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => router.push("/dashboard")}
          >
            <LayoutDashboardIcon />
            <span>Dashboard</span>
          </DropdownMenuItem>

          {isAdmin && (
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => router.push("/admin")}
            >
              <ShieldCheckIcon />
              <span>Admin Panel</span>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem
            variant="destructive"
            className="cursor-pointer"
            onClick={() => signOutMutation.mutate()}
            disabled={signOutMutation.isPending}
          >
            {signOutMutation.isPending ? <Spinner /> : <LogOutIcon />}
            <span>{signOutMutation.isPending ? "Signing out..." : "Sign Out"}</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
