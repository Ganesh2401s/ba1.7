"use client";
import { useRouter } from "next/navigation";
import { Button } from "../ui/button";
import { useAuthInfo } from "./auth-query-provider";
// import { AuthContext } from "better-auth";

export default function SignInBtn() {
  const auth = useAuthInfo();
  const sessionExists = auth?.data?.session;
  const router = useRouter();

  const handleSignIn = () => {
    router.push("/sign-in");
  };
  return !sessionExists ? (
    <Button onClick={handleSignIn}>Sign In</Button>
  ) : null;
}
