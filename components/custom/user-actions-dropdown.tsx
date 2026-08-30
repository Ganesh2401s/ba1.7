"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  MoreHorizontal,
  ShieldCheck,
  UserCheck,
  Trash2,
  Ban,
  RotateCcw,
  Check,
  User,
  Shield,
  Stethoscope,
  HeartHandshake,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  username?: string | null;
  role?: string | null;
  banned?: boolean | null;
  createdAt?: string | Date;
}

interface UserActionsDropdownProps {
  user: AdminUserRecord;
}

const availableRoles = [
  {
    id: "admin",
    name: "Admin",
    description: "Full administrative access and user management rights.",
    icon: Shield,
  },
  {
    id: "user",
    name: "Standard User",
    description: "Standard registered user with regular application access.",
    icon: User,
  },
  {
    id: "doctor",
    name: "Doctor",
    description: "Healthcare provider with elevated clinical permissions.",
    icon: Stethoscope,
  },
  {
    id: "patient",
    name: "Patient",
    description: "Patient profile with personal health record access.",
    icon: HeartHandshake,
  },
];

export default function UserActionsDropdown({ user }: UserActionsDropdownProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState(user.role || "user");
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [isImpersonating, setIsImpersonating] = useState(false);
  const [isTogglingBan, setIsTogglingBan] = useState(false);

  // Handle Role Change
  const handleSaveRole = async () => {
    if (selectedRole === user.role) {
      setIsEditDialogOpen(false);
      return;
    }

    try {
      setIsUpdatingRole(true);
      const res = await authClient.admin.setRole({
        userId: user.id,
        role: selectedRole as any,
      });

      if (res?.error) {
        toast.add({
          title: "Failed to update role",
          description: res.error.message || "An error occurred while changing the role.",
        });
      } else {
        toast.add({
          title: "Role updated successfully",
          description: `${user.name || user.username || "User"} is now assigned the "${selectedRole}" role.`,
        });
        queryClient.invalidateQueries({ queryKey: ["users"] });
        setIsEditDialogOpen(false);
      }
    } catch (err: any) {
      toast.add({
        title: "Role update failed",
        description: err.message || "An unexpected error occurred.",
      });
    } finally {
      setIsUpdatingRole(false);
    }
  };

  // Handle Impersonation
  const handleImpersonate = async () => {
    try {
      setIsImpersonating(true);
      const res = await authClient.admin.impersonateUser({
        userId: user.id,
      });

      if (res?.error) {
        toast.add({
          title: "Impersonation failed",
          description: res.error.message || "Cannot impersonate this user account.",
        });
        setIsImpersonating(false);
      } else {
        toast.add({
          title: "Impersonation started",
          description: `Now acting as ${user.name || user.username || user.email}`,
        });
        queryClient.invalidateQueries({ queryKey: ["betterAuth"] });
        router.push("/dashboard");
      }
    } catch (err: any) {
      setIsImpersonating(false);
      toast.add({
        title: "Impersonation error",
        description: err.message || "Failed to start user impersonation.",
      });
    }
  };

  // Handle Ban / Unban
  const handleToggleBan = async () => {
    try {
      setIsTogglingBan(true);
      if (user.banned) {
        const res = await authClient.admin.unbanUser({ userId: user.id });
        if (res?.error) {
          toast.add({
            title: "Unban failed",
            description: res.error.message || "Unable to unban user.",
          });
        } else {
          toast.add({
            title: "User unbanned",
            description: `${user.name || user.username} has been unbanned.`,
          });
          queryClient.invalidateQueries({ queryKey: ["users"] });
        }
      } else {
        const res = await authClient.admin.banUser({ userId: user.id });
        if (res?.error) {
          toast.add({
            title: "Ban failed",
            description: res.error.message || "Unable to ban user.",
          });
        } else {
          toast.add({
            title: "User banned",
            description: `${user.name || user.username} has been suspended.`,
          });
          queryClient.invalidateQueries({ queryKey: ["users"] });
        }
      }
    } catch (err: any) {
      toast.add({
        title: "Action failed",
        description: err.message || "Could not update user ban status.",
      });
    } finally {
      setIsTogglingBan(false);
    }
  };

  // Handle Delete
  const handleDeleteUser = async () => {
    try {
      setIsDeletingUser(true);
      const res = await authClient.admin.removeUser({
        userId: user.id,
      });

      if (res?.error) {
        toast.add({
          title: "Delete failed",
          description: res.error.message || "Unable to delete user.",
        });
      } else {
        toast.add({
          title: "User deleted",
          description: `${user.name || user.username || user.email} was removed permanently.`,
        });
        queryClient.invalidateQueries({ queryKey: ["users"] });
        setIsDeleteDialogOpen(false);
      }
    } catch (err: any) {
      toast.add({
        title: "Error deleting user",
        description: err.message || "An unexpected error occurred.",
      });
    } finally {
      setIsDeletingUser(false);
    }
  };

  const isBusy = isImpersonating || isTogglingBan;

  return (
    <>
      {/* Three-Dot Dropdown Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger
          className="flex size-8 cursor-pointer items-center justify-center rounded-xl border border-border/50 bg-background/50 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground hover:border-border focus:outline-none focus:ring-2 focus:ring-ring/30 select-none"
          aria-label="Open user actions"
        >
          {isBusy ? <Spinner /> : <MoreHorizontal />}
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-52 p-1.5 shadow-xl">
          <DropdownMenuGroup>
            <DropdownMenuLabel>User Actions</DropdownMenuLabel>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            {/* Edit Role Option */}
            <DropdownMenuItem
              className="cursor-pointer font-medium"
              onClick={() => {
                setSelectedRole(user.role || "user");
                setIsEditDialogOpen(true);
              }}
            >
              <ShieldCheck />
              <span>Edit User Role</span>
            </DropdownMenuItem>

            {/* Impersonate Option */}
            <DropdownMenuItem
              className="cursor-pointer font-medium"
              onClick={handleImpersonate}
              disabled={isImpersonating || user.role === "admin"}
            >
              <UserCheck />
              <span>Impersonate User</span>
            </DropdownMenuItem>

            {/* Ban / Unban Option */}
            {user.role !== "admin" && (
              <DropdownMenuItem
                className="cursor-pointer font-medium"
                onClick={handleToggleBan}
                disabled={isTogglingBan}
              >
                {user.banned ? (
                  <>
                    <RotateCcw />
                    <span>Unban User</span>
                  </>
                ) : (
                  <>
                    <Ban />
                    <span>Ban / Suspend</span>
                  </>
                )}
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>

          {/* Delete Option (for non-admins) */}
          {user.role !== "admin" && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  variant="destructive"
                  className="cursor-pointer font-medium"
                  onClick={() => setIsDeleteDialogOpen(true)}
                >
                  <Trash2 />
                  <span>Delete Account</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Edit Role Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="text-primary" />
              Change User Role
            </DialogTitle>
            <DialogDescription>
              Assign a new permission role for{" "}
              <span className="font-semibold text-foreground">
                {user.name || user.username || user.email}
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          {/* Role Selection Cards */}
          <div className="flex flex-col gap-2 py-2">
            {availableRoles.map((role) => {
              const isSelected = selectedRole === role.id;
              const Icon = role.icon;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(role.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl border p-3 text-left transition-colors",
                    isSelected
                      ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                      : "border-border/60 bg-card/50 hover:bg-muted/40 hover:border-border"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "flex size-9 items-center justify-center rounded-lg",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      <Icon className="size-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {role.name}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {role.description}
                      </p>
                    </div>
                  </div>
                  {isSelected && (
                    <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-3" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
              disabled={isUpdatingRole}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSaveRole}
              disabled={isUpdatingRole}
            >
              {isUpdatingRole && <Spinner data-icon="inline-start" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 />
              Delete User Account
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-foreground">
                {user.name || user.username || user.email}
              </span>
              ? All corresponding account data, sessions, and records will be erased.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">
            <strong>Warning:</strong> The user will be immediately logged out and will lose all access to the system.
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
              disabled={isDeletingUser}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteUser}
              disabled={isDeletingUser}
            >
              {isDeletingUser ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <Trash2 data-icon="inline-start" />
              )}
              Delete Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
