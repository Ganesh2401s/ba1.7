import { Suspense } from "react";
import OTPComponent from "@/components/custom/otp-component";

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center">
      <Suspense fallback={<p>Loading...</p>}>
        <OTPComponent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
