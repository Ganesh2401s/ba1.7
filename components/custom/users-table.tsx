"use client";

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
import { Badge } from "@/components/ui/badge";
import { authClient } from "@/lib/auth-client";
import ImpersonateUser from "./user-impersonation";
import UserRoleEdit from "./edit-user-role";
import DeleteUser from "./delete-user";
import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";

export default function UsersTanstackTable() {
  const loadUsers = async () => {
    const response = await authClient.admin.listUsers({
      query: { sortBy: "name" },
    });
    return response?.data?.users ?? [];
  };

  const usersData = useQuery({
    queryKey: ["users"],
    queryFn: loadUsers,
    staleTime: 1000 * 60,
  });

  if (usersData.isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <span className="text-muted-foreground">Loading users from database...</span>
        </CardContent>
      </Card>
    );
  }

  if (usersData.isError) {
    return (
      <Card className="border-destructive/50 bg-destructive/5">
        <CardContent className="p-6 text-destructive">
          <p>{usersData.error?.message || "An error occurred while fetching users."}</p>
        </CardContent>
      </Card>
    );
  }

  const users = usersData.data ?? [];

  return (
    <Card className="shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
        <div>
          <CardTitle className="text-xl font-semibold flex items-center gap-2">
            <Users className="h-5 w-5 text-muted-foreground" />
            User Directory
          </CardTitle>
          <CardDescription className="mt-1">
            Total registered users: <span className="font-semibold text-foreground">{users.length}</span>
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">S.No.</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user, index) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{index + 1}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{user.name}</span>
                      {user.role === "admin" ? null : (
                        <DeleteUser userId={user.id as string} />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{user.email}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <UserRoleEdit userID={user.id as string} classname="" />
                      <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                        {user.role}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.emailVerified ? "outline" : "destructive"}>
                      {user.emailVerified ? "Yes" : "No"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {user.banned ? (
                      <Badge variant="destructive">Banned</Badge>
                    ) : (
                      <Badge variant="outline" className="border-green-600/30 text-green-600 bg-green-500/10">Active</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <ImpersonateUser userId={user.id as string} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

