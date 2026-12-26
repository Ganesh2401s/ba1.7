'use client';

import { authClient } from '@/lib/auth-client';
import { useQueryClient } from '@tanstack/react-query';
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
import { Input } from '@/components/ui/input';

import Link from 'next/link';
import GitHubBtn from '@/components/custom/github-btn';
import GoogleBtn from '@/components/custom/google-btn';
import { useCallback, useEffect, useRef } from 'react';
import { useDebounceCallback } from 'usehooks-ts';
import { HeartPulse, Undo2 } from 'lucide-react';
import { APIError } from 'better-auth';
import { cn } from '@/lib/utils';

const credentialSchema = z.object({
  name: z
    .string()
    .min(3, 'Name must be at least 3 characters long')
    .max(20, 'Name must not be longer than 20 characters.'),
  username: z
    .string()
    .min(8, { message: 'Username must be at least 8 characters long' })
    .max(20, { message: 'Username must not be longer than 20 characters.' })
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores.'),
  email: z.email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters long' })
    .max(20, { message: 'Password must not be longer than 20 characters.' }),
});

export default function SignUpForm() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Holds the controller for the *latest* username check request
  const abortControllerRef = useRef<AbortController | null>(null);

  const form = useForm<z.infer<typeof credentialSchema>>({
    resolver: zodResolver(credentialSchema),
    defaultValues: {
      username: '',
      name: '',
      email: '',
      password: '',
    },
  });

  // Core username availability check
  const checkUsernameAvailability = useCallback(
    async (username: string) => {
      // Only check if username passes basic validation
      if (!username || username.length < 8 || !/^[a-zA-Z0-9_]+$/.test(username)) {
        return;
      }

      // Create a *local* controller for this request
      const controller = new AbortController();

      // Mark any previous request as "stale" by replacing the ref
      abortControllerRef.current = controller;

      try {
        const { data: response, error } = await authClient.isUsernameAvailable({
          username,
          // If your authClient supports it, you can add:
          // signal: controller.signal,
        });

        // If another request has started after this one, ignore this result
        if (abortControllerRef.current !== controller) {
          return;
        }

        if (response?.available) {
          form.clearErrors('username');
        } else {
          form.setError('username', {
            type: 'manual',
            message: error?.message || 'Username already taken',
          });
        }
      } catch (err) {
        // Ignore errors for stale requests
        if (abortControllerRef.current !== controller) {
          return;
        }

        console.error('Error checking username availability:', err);
      }
    },
    [form]
  );

  // Debounced version to avoid spamming the backend
  const debouncedCheck = useDebounceCallback(checkUsernameAvailability, 1000);

  // Properly subscribe to form changes and clean up
  useEffect(() => {
    const subscription = form.watch((data) => {
      if (data.username !== undefined) {
        debouncedCheck(data.username);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [form, debouncedCheck]);

  async function onSubmit(userdata: z.infer<typeof credentialSchema>) {
    // Invalidate any in-flight username requests (mark them as stale)
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;

    await authClient.signUp.email(
      {
        name: userdata.name,
        username: userdata.username,
        email: userdata.email,
        password: userdata.password,
        callbackURL: '/onboarding',
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['betterAuth'] });
          router.push(`/verify-email?email=${encodeURIComponent(userdata.email)}`);
          toast.add({ title: 'Verify your email address' });
        },
        onError: (error) => {
          if (error instanceof APIError) {
            toast.add({ title: error.message });
          } else {
            toast.add({ title: 'Something went wrong during sign up' });
          }
        },
      }
    );
  }

  return (
    <Card
      className={cn(
        'mx-auto w-full gap-3 py-4 selection:bg-transparent sm:w-[60%] sm:min-w-md md:min-w-3xl',
        'rounded-2xl border border-primary/20 bg-card/60 shadow-xl backdrop-blur-md',
        'transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10'
      )}
    >
      <CardHeader className="mx-auto w-[90%] gap-1 pb-0 text-center">
        <CardTitle className="mb-1 flex flex-col gap-2 text-foreground">
          {/* <span>Welcome to</span> */}
          <div className="flex w-full items-center justify-center text-center">
            <Link href="/" className="group flex items-center gap-2 transition-all">
              <div className="bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground flex h-10 w-10 items-center justify-center rounded-xl shadow-sm transition-all duration-300">
                <HeartPulse className="h-6 w-6 transition-transform duration-300 group-hover:scale-110" />
              </div>
              <span className="from-primary bg-linear-to-r to-violet-600 bg-clip-text text-2xl font-bold text-transparent">
                MediXcare
              </span>
            </Link>
          </div>
        </CardTitle>
        <CardDescription className="text-sm text-muted-foreground">
          Sign up using social logins
        </CardDescription>
      </CardHeader>

      <div className="mx-auto flex w-xs max-w-60 justify-evenly gap-y-3 sm:w-md md:flex-row">
        <GitHubBtn />
        <GoogleBtn />
      </div>

      <div className="mx-auto my-1 flex w-full items-center justify-center gap-2">
        <div className="h-px flex-1 bg-linear-to-r from-primary/30 to-violet-500/50"></div>
        <span className="text-xs font-medium text-muted-foreground">
          Or continue with Email & Username
        </span>
        <div className="h-px flex-1 bg-linear-to-l from-primary/30 to-violet-500/50"></div>
      </div>

      <CardContent>
        <form id="form-rhf-input" onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup className="grid grid-cols-1 gap-x-10 gap-y-3 px-2 md:grid-cols-2 md:gap-y-4 md:px-10">
            {/* Full Name Input */}
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-1.5">
                  <FieldLabel htmlFor="form-rhf-input-name">Name</FieldLabel>
                  <Input
                    {...field}
                    id="form-rhf-input-name"
                    aria-invalid={fieldState.invalid}
                    placeholder="Bruce Wayne"
                    autoComplete="name"
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} className="text-xs" />}
                </Field>
              )}
            />

            {/* Username Input Field */}
            <Controller
              name="username"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-1.5">
                  <FieldLabel htmlFor="form-rhf-input-username">Username</FieldLabel>
                  <Input
                    {...field}
                    id="form-rhf-input-username"
                    aria-invalid={fieldState.invalid}
                    placeholder="brucewayne_07"
                    autoComplete="username"
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} className="text-xs" />}
                </Field>
              )}
            />

            {/* Email Input Field */}
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-1.5">
                  <FieldLabel htmlFor="form-rhf-input-email">Email</FieldLabel>
                  <Input
                    {...field}
                    id="form-rhf-input-email"
                    aria-invalid={fieldState.invalid}
                    placeholder="brucewayne@gmail.com"
                    type="email"
                    autoComplete="email"
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} className="text-xs" />}
                </Field>
              )}
            />

            {/* Password Input Field */}
            <Controller
              name="password"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-1.5">
                  <FieldLabel htmlFor="form-rhf-input-password">Password</FieldLabel>
                  <Input
                    {...field}
                    id="form-rhf-input-password"
                    aria-invalid={fieldState.invalid}
                    placeholder="iamVengeance"
                    autoComplete="new-password"
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} className="text-xs" />}
                </Field>
              )}
            />
          </FieldGroup>
        </form>
      </CardContent>

      <CardFooter className="mt-1 flex flex-col border-t-0 pt-0">
        <Field
          orientation="horizontal"
          className="mx-auto flex w-[60%] place-content-center place-items-center justify-center gap-1"
        >
          <Button
            className="rounded-xl border border-border/80 ring-0 hover:scale-102 active:scale-102"
            type="button"
            variant="outline"
            onClick={() => form.reset()}
            aria-label="Reset form"
          >
            <Undo2 />
          </Button>
          <Button
            type="submit"
            form="form-rhf-input"
            className="rounded-xl px-6 font-semibold shadow-md transition-all duration-300 hover:shadow-lg hover:shadow-primary/10 active:scale-95"
          >
            Submit
          </Button>
        </Field>
        <div className="mt-1 flex place-content-center place-items-center">
          <p className="text-sm text-muted-foreground">Already an existing user?</p>
          <Button
            className="-ml hover:scale-102 hover:font-semibold active:scale-98 hover:text-primary"
            variant="link"
          >
            <Link href="/sign-in">Sign In</Link>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
