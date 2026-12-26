import { Suspense } from "react";
import OTPComponent from "@/components/custom/otp-component";

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center overflow-hidden px-4 py-4">
      <Suspense fallback={<p>Loading...</p>}>
        <OTPComponent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
