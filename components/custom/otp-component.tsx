'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toast } from '@/components/ui/toast';
import { useRouter } from 'next/navigation';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '../ui/input-otp';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { authClient } from '@/lib/auth-client';
import { use } from 'react';
import { KeyRound, Mail, RefreshCw } from 'lucide-react';

const formSchema = z.object({
  otp: z.string().length(6, { error: 'OTP must be 6 digits' }),
});

export default function OTPComponent({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const params = use(searchParams);
  const router = useRouter();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      otp: '',
    },
  });

  async function onSubmit(data: z.infer<typeof formSchema>) {
    if (!params?.email) {
      toast.add({ title: 'Missing email in URL' });
      return;
    }

    await authClient.emailOtp.verifyEmail(
      {
        email: params.email,
        otp: data.otp,
      },
      {
        onSuccess: async () => {
          form.reset();
          console.log(`Email verified successfully: ${params.email}`);
          toast.add({ title: 'Email Verified' });
          router.push('/dashboard');
          setInterval(() => {
            window.location.reload();
          }, 500);
        },
      }
    );
  }

  return (
    <Card className="border-border/50 bg-card/60 w-full shadow-xl backdrop-blur-md transition-all duration-300 sm:max-w-md">
      <CardHeader className="pb-4 text-center">
        <div className="bg-primary/10 text-primary mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl">
          <KeyRound className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl font-bold">Email Verification</CardTitle>
        <CardDescription className="text-muted-foreground mt-2 text-sm">
          {params?.email ? (
            <span className="inline-flex items-center justify-center gap-1.5">
              <Mail className="h-3.5 w-3.5" /> We sent a 6-digit OTP to{' '}
              <strong className="text-foreground">{params.email}</strong>
            </span>
          ) : (
            'Verify your email by entering the 6-digit OTP.'
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="pb-4">
        <form id="form-rhf" onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup className="flex flex-col items-center justify-center">
            <Controller
              name="otp"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field
                  data-invalid={fieldState.invalid}
                  className="flex w-full flex-col items-center gap-4"
                >
                  <FieldLabel htmlFor={field.name} className="sr-only">
                    One-Time Password
                  </FieldLabel>
                  <InputOTP
                    {...field}
                    id={field.name}
                    maxLength={6}
                    pattern={REGEXP_ONLY_DIGITS}
                    className="mx-auto"
                  >
                    <InputOTPGroup className="gap-2.5">
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <InputOTPSlot
                          key={i}
                          index={i}
                          className="border-input/60 bg-background/50 focus-visible:border-primary focus-visible:ring-primary/20 dark:bg-background/20 size-12 rounded-xl border font-mono text-xl font-semibold shadow-inner transition-all focus-visible:ring-2"
                        />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} className="mt-1 text-center text-xs" />
                  )}
                </Field>
              )}
            />
          </FieldGroup>
        </form>
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="hover:bg-muted gap-2 font-medium"
          onClick={() => form.reset()}
        >
          <RefreshCw className="text-muted-foreground h-3.5 w-3.5" />
          Reset
        </Button>
        <Button
          type="submit"
          form="form-rhf"
          size="default"
          className="px-8 shadow-md transition-all duration-300 hover:shadow-lg"
        >
          Verify OTP
        </Button>
      </CardFooter>
    </Card>
  );
}
