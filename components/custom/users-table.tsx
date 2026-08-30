"use client";

import { useState, useMemo } from "react";
import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ShieldCheck,
  UserCheck,
  Mail,
  Calendar,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Filter,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import UserActionsDropdown, { AdminUserRecord } from "./user-actions-dropdown";
import { cn } from "@/lib/utils";

type SortField = "name" | "email" | "role" | "createdAt";
type SortDirection = "asc" | "desc";

export default function UsersTanstackTable() {
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("createdAt");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Fetch users from BetterAuth Admin Client
  const {
    data: allUsers = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const response = await authClient.admin.listUsers({
        query: {
          limit: 200,
          sortBy: "createdAt",
          sortDirection: "desc",
        },
      });
      const usersList = (response?.data?.users ?? []) as AdminUserRecord[];
      return usersList;
    },
    staleTime: 1000 * 60,
  });

  // Filter & Sort users
  const processedUsers = useMemo(() => {
    let result = [...allUsers];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (u) =>
          u.name?.toLowerCase().includes(query) ||
          u.email?.toLowerCase().includes(query) ||
          u.username?.toLowerCase().includes(query) ||
          u.role?.toLowerCase().includes(query)
      );
    }

    // Role filter
    if (roleFilter !== "all") {
      result = result.filter((u) => (u.role || "user") === roleFilter);
    }

    // Status filter
    if (statusFilter === "active") {
      result = result.filter((u) => !u.banned);
    } else if (statusFilter === "banned") {
      result = result.filter((u) => u.banned);
    } else if (statusFilter === "verified") {
      result = result.filter((u) => u.emailVerified);
    } else if (statusFilter === "unverified") {
      result = result.filter((u) => !u.emailVerified);
    }

    // Sorting
    result.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (sortField === "createdAt") {
        const aDate = aVal ? new Date(aVal).getTime() : 0;
        const bDate = bVal ? new Date(bVal).getTime() : 0;
        return sortDirection === "asc" ? aDate - bDate : bDate - aDate;
      }

      const strA = (aVal ?? "").toString().toLowerCase();
      const strB = (bVal ?? "").toString().toLowerCase();

      if (strA < strB) return sortDirection === "asc" ? -1 : 1;
      if (strA > strB) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return result;
  }, [allUsers, searchQuery, roleFilter, statusFilter, sortField, sortDirection]);

  // Pagination calculation
  const totalItems = processedUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const validPage = Math.min(currentPage, totalPages);

  const paginatedUsers = useMemo(() => {
    const startIndex = (validPage - 1) * pageSize;
    return processedUsers.slice(startIndex, startIndex + pageSize);
  }, [processedUsers, validPage, pageSize]);

  // Statistics
  const stats = useMemo(() => {
    const total = allUsers.length;
    const active = allUsers.filter((u) => !u.banned).length;
    const admins = allUsers.filter((u) => u.role === "admin").length;
    const verified = allUsers.filter((u) => u.emailVerified).length;
    return { total, active, admins, verified };
  }, [allUsers]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection(field === "createdAt" ? "desc" : "asc");
    }
  };

  const resetFilters = () => {
    setSearchQuery("");
    setRoleFilter("all");
    setStatusFilter("all");
    setSortField("createdAt");
    setSortDirection("desc");
    setCurrentPage(1);
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" || roleFilter !== "all" || statusFilter !== "all";

  return (
    <div className="flex flex-col gap-6">
      {/* Top Metrics Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users className="size-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Users</p>
              <p className="text-xl font-bold tracking-tight text-foreground">
                {isLoading ? <Skeleton className="h-6 w-12 mt-1" /> : stats.total}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserCheck className="size-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Active Users</p>
              <p className="text-xl font-bold tracking-tight text-foreground">
                {isLoading ? <Skeleton className="h-6 w-12 mt-1" /> : stats.active}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="size-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Admins</p>
              <p className="text-xl font-bold tracking-tight text-foreground">
                {isLoading ? <Skeleton className="h-6 w-12 mt-1" /> : stats.admins}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <CheckCircle2 className="size-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Verified</p>
              <p className="text-xl font-bold tracking-tight text-foreground">
                {isLoading ? <Skeleton className="h-6 w-12 mt-1" /> : stats.verified}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="overflow-hidden">
        {/* Header & Controls Toolbar */}
        <CardHeader className="flex flex-col gap-4 border-b pb-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg font-bold">
                <Users className="size-5 text-primary" />
                User Management Directory
              </CardTitle>
              <CardDescription className="mt-0.5 text-xs">
                Manage, filter, and inspect user profiles, role assignments, and account access.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
              >
                {isFetching ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <RefreshCw data-icon="inline-start" />
                )}
                Refresh
              </Button>
            </div>
          </div>

          {/* Search & Filters Row */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or username..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9 pl-9 pr-8 text-xs sm:text-sm bg-muted/30"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Role Filter Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger
                className="flex h-9 cursor-pointer items-center justify-between gap-2 rounded-2xl border border-border/80 bg-background px-3 text-xs font-medium text-foreground hover:bg-muted/50 focus:outline-none"
              >
                <div className="flex items-center gap-1.5">
                  <Filter className="size-3.5 text-muted-foreground" />
                  <span>
                    Role:{" "}
                    <span className="font-semibold capitalize">
                      {roleFilter === "all" ? "All Roles" : roleFilter}
                    </span>
                  </span>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => { setRoleFilter("all"); setCurrentPage(1); }}>
                    All Roles
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setRoleFilter("admin"); setCurrentPage(1); }}>
                    Admin
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setRoleFilter("user"); setCurrentPage(1); }}>
                    Standard User
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setRoleFilter("doctor"); setCurrentPage(1); }}>
                    Doctor
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setRoleFilter("patient"); setCurrentPage(1); }}>
                    Patient
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Status Filter Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger
                className="flex h-9 cursor-pointer items-center justify-between gap-2 rounded-2xl border border-border/80 bg-background px-3 text-xs font-medium text-foreground hover:bg-muted/50 focus:outline-none"
              >
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-muted-foreground" />
                  <span>
                    Status:{" "}
                    <span className="font-semibold capitalize">
                      {statusFilter === "all" ? "All Status" : statusFilter}
                    </span>
                  </span>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => { setStatusFilter("all"); setCurrentPage(1); }}>
                    All Status
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setStatusFilter("active"); setCurrentPage(1); }}>
                    Active Only
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setStatusFilter("banned"); setCurrentPage(1); }}>
                    Banned Only
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setStatusFilter("verified"); setCurrentPage(1); }}>
                    Email Verified
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setStatusFilter("unverified"); setCurrentPage(1); }}>
                    Unverified
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Reset Filters */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <X data-icon="inline-start" />
                Reset
              </Button>
            )}
          </div>
        </CardHeader>

        {/* Table Content */}
        <CardContent className="p-0">
          {isError ? (
            <div className="p-6">
              <Alert variant="destructive">
                <AlertTitle>Failed to load users</AlertTitle>
                <AlertDescription>
                  {error?.message || "An unexpected error occurred while fetching users."}
                </AlertDescription>
              </Alert>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                className="mt-4"
              >
                Try Again
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    {/* User Profile Info */}
                    <TableHead
                      className="cursor-pointer select-none font-semibold text-xs py-3"
                      onClick={() => handleSort("name")}
                    >
                      <div className="flex items-center gap-1.5">
                        <span>User</span>
                        {sortField === "name" ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="size-3.5 text-primary" />
                          ) : (
                            <ArrowDown className="size-3.5 text-primary" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3.5 opacity-40" />
                        )}
                      </div>
                    </TableHead>

                    {/* Email */}
                    <TableHead
                      className="cursor-pointer select-none font-semibold text-xs py-3"
                      onClick={() => handleSort("email")}
                    >
                      <div className="flex items-center gap-1.5">
                        <Mail className="size-3.5 text-muted-foreground" />
                        <span>Email</span>
                        {sortField === "email" ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="size-3.5 text-primary" />
                          ) : (
                            <ArrowDown className="size-3.5 text-primary" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3.5 opacity-40" />
                        )}
                      </div>
                    </TableHead>

                    {/* Role */}
                    <TableHead
                      className="cursor-pointer select-none font-semibold text-xs py-3"
                      onClick={() => handleSort("role")}
                    >
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="size-3.5 text-muted-foreground" />
                        <span>Role</span>
                        {sortField === "role" ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="size-3.5 text-primary" />
                          ) : (
                            <ArrowDown className="size-3.5 text-primary" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3.5 opacity-40" />
                        )}
                      </div>
                    </TableHead>

                    {/* Status */}
                    <TableHead className="font-semibold text-xs py-3">
                      Status
                    </TableHead>

                    {/* Joined Date */}
                    <TableHead
                      className="cursor-pointer select-none font-semibold text-xs py-3"
                      onClick={() => handleSort("createdAt")}
                    >
                      <div className="flex items-center gap-1.5">
                        <Calendar className="size-3.5 text-muted-foreground" />
                        <span>Joined</span>
                        {sortField === "createdAt" ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="size-3.5 text-primary" />
                          ) : (
                            <ArrowDown className="size-3.5 text-primary" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3.5 opacity-40" />
                        )}
                      </div>
                    </TableHead>

                    {/* Actions */}
                    <TableHead className="text-right font-semibold text-xs py-3 pr-6">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {isLoading ? (
                    // Loading skeleton rows
                    Array.from({ length: pageSize }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell className="py-3">
                          <div className="flex items-center gap-3">
                            <Skeleton className="size-8 rounded-full shrink-0" />
                            <div className="flex flex-col gap-1.5">
                              <Skeleton className="h-3.5 w-28" />
                              <Skeleton className="h-2.5 w-16" />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-3">
                          <Skeleton className="h-3.5 w-36" />
                        </TableCell>
                        <TableCell className="py-3">
                          <Skeleton className="h-5 w-16 rounded-full" />
                        </TableCell>
                        <TableCell className="py-3">
                          <Skeleton className="h-5 w-14 rounded-full" />
                        </TableCell>
                        <TableCell className="py-3">
                          <Skeleton className="h-3.5 w-20" />
                        </TableCell>
                        <TableCell className="py-3 text-right pr-6">
                          <Skeleton className="size-8 ml-auto rounded-xl" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : paginatedUsers.length === 0 ? (
                    // Empty search state with shadcn Empty component
                    <TableRow>
                      <TableCell colSpan={6} className="py-8">
                        <Empty>
                          <EmptyHeader>
                            <EmptyMedia variant="icon">
                              <Search />
                            </EmptyMedia>
                            <EmptyTitle>No users found</EmptyTitle>
                            <EmptyDescription>
                              {hasActiveFilters
                                ? "No users match your active filters or search term."
                                : "No registered users currently exist in the database."}
                            </EmptyDescription>
                          </EmptyHeader>
                          {hasActiveFilters && (
                            <EmptyContent>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={resetFilters}
                              >
                                Clear All Filters
                              </Button>
                            </EmptyContent>
                          )}
                        </Empty>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedUsers.map((user) => {
                      const initial = (user.name || user.username || user.email || "U")
                        .charAt(0)
                        .toUpperCase();
                      const joinedDate = user.createdAt
                        ? format(new Date(user.createdAt), "MMM d, yyyy")
                        : "—";

                      return (
                        <TableRow
                          key={user.id}
                          className="hover:bg-muted/40 transition-colors"
                        >
                          {/* User Avatar, Name & Username */}
                          <TableCell className="py-3 font-medium">
                            <div className="flex items-center gap-3">
                              <Avatar size="sm">
                                {user.image && (
                                  <AvatarImage
                                    src={user.image}
                                    alt={user.name || "User"}
                                  />
                                )}
                                <AvatarFallback>{initial}</AvatarFallback>
                              </Avatar>

                              {/* Name & Username */}
                              <div className="flex flex-col min-w-0">
                                <span className="truncate text-sm font-semibold text-foreground">
                                  {user.name || "Unnamed User"}
                                </span>
                                <span className="truncate text-xs text-muted-foreground">
                                  {user.username ? `@${user.username}` : "No username"}
                                </span>
                              </div>
                            </div>
                          </TableCell>

                          {/* Email & Verified Badge */}
                          <TableCell className="py-3">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-foreground truncate max-w-[180px]">
                                {user.email}
                              </span>
                              {user.emailVerified ? (
                                <Badge variant="outline" className="gap-1 text-[10px] px-1.5 py-0">
                                  <CheckCircle2 className="size-3 text-primary" />
                                  Verified
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="gap-1 text-[10px] px-1.5 py-0">
                                  <XCircle className="size-3 text-muted-foreground" />
                                  Unverified
                                </Badge>
                              )}
                            </div>
                          </TableCell>

                          {/* Role */}
                          <TableCell className="py-3">
                            <Badge
                              variant={user.role === "admin" ? "default" : "secondary"}
                              className="capitalize text-[11px] font-medium px-2.5 py-0.5"
                            >
                              {user.role || "user"}
                            </Badge>
                          </TableCell>

                          {/* Status */}
                          <TableCell className="py-3">
                            {user.banned ? (
                              <Badge variant="destructive" className="text-[11px] px-2 py-0.5">
                                Banned
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[11px] px-2 py-0.5">
                                Active
                              </Badge>
                            )}
                          </TableCell>

                          {/* Created Date */}
                          <TableCell className="py-3 text-xs text-muted-foreground whitespace-nowrap">
                            {joinedDate}
                          </TableCell>

                          {/* Three-Dot Actions Dropdown */}
                          <TableCell className="py-3 text-right pr-6">
                            <div className="flex items-center justify-end">
                              <UserActionsDropdown user={user} />
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>

        {/* Pagination & Footer Controls */}
        <div className="flex flex-col items-center justify-between gap-4 border-t px-6 py-4 sm:flex-row bg-card">
          {/* Summary & Page Size selector */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>
              Showing{" "}
              <span className="font-semibold text-foreground">
                {totalItems === 0 ? 0 : (validPage - 1) * pageSize + 1}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-foreground">
                {Math.min(validPage * pageSize, totalItems)}
              </span>{" "}
              of <span className="font-semibold text-foreground">{totalItems}</span> users
            </span>

            {/* Page Size Selector */}
            <div className="flex items-center gap-1.5">
              <span>Per page:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="h-7 rounded-lg border border-border/80 bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          {/* Pagination Navigation */}
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setCurrentPage(1)}
              disabled={validPage <= 1 || isLoading}
              aria-label="First page"
            >
              <ChevronsLeft />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={validPage <= 1 || isLoading}
              aria-label="Previous page"
            >
              <ChevronLeft />
            </Button>

            {/* Page Indicator */}
            <div className="flex items-center gap-1 px-2 text-xs font-medium text-foreground">
              <span>Page</span>
              <span className="font-semibold text-primary">{validPage}</span>
              <span>of</span>
              <span className="font-semibold">{totalPages}</span>
            </div>

            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={validPage >= totalPages || isLoading}
              aria-label="Next page"
            >
              <ChevronRight />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setCurrentPage(totalPages)}
              disabled={validPage >= totalPages || isLoading}
              aria-label="Last page"
            >
              <ChevronsRight />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
