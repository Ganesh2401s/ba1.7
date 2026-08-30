"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon, LogOutIcon, LogInIcon } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { useAuthInfo } from "./auth-query-provider";
import UserAvatar from "./user-avatar";
import { toast } from "@/components/ui/toast";

export default function NavbarAuthActions() {
  const auth = useAuthInfo();
  const router = useRouter();
  const queryClient = useQueryClient();

  const sessionExists = auth?.data?.session;

  const signOutMutation = useMutation({
    mutationFn: async () => {
      await authClient.signOut();
    },
    onError: (error) => {
      toast.add({ title: "Sign out failed."});
    },
    onSuccess: () => {
      router.push("/sign-in");
      queryClient.invalidateQueries({ queryKey: ["betterAuth"] });
    },
  });

  if (auth?.isLoading) {
    return <div className="bg-muted/60 h-9 w-28 animate-pulse rounded-xl" />;
  }

  if (!sessionExists) {
    return (
      <Button
        onClick={() => router.push("/sign-in")}
        className="rounded-xl px-4 shadow-sm"
      >
        <LogInIcon className="size-4" />
        <span>Sign in</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            className="rounded-2xl border-none bg-black p-3 shadow-sm"
          >
            <UserAvatar />
            <span className="hidden md:inline">{auth.data?.user.username}</span>
            <ChevronDownIcon className="size-4 opacity-70" />
          </Button>
        }
      >
        <span className="sr-only">Open account menu</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem
          variant="destructive"
          onClick={() => signOutMutation.mutate()}
          disabled={signOutMutation.isPending}
        >
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
