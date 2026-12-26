'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toast } from '@/components/ui/toast';
import * as z from 'zod';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Field,
  // FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import GitHubBtn from '@/components/custom/github-btn';
import GoogleBtn from '@/components/custom/google-btn';
import { cn } from '@/lib/utils';
import { authClient } from '@/lib/auth-client';
import { HeartPulse, Undo2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';

const signInSchema = z.object({
  username: z
    .string()
    .min(8, 'Username must be atleast 8 characters long')
    .max(20, 'Username must not be longer than 20 characters.'),
  password: z
    .string()
    .min(8, 'Password must be atleast 8 characters long')
    .max(20, 'Password must not be longer than 20 characters.'),
});

export default function SignInForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<z.infer<typeof signInSchema>>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  async function onSubmit(values: z.infer<typeof signInSchema>) {
    await authClient.signIn.username(
      {
        username: values.username,
        password: values.password,
      },
      {
        onSuccess: () => {
          form.reset();
          toast.add({ title: 'User Logged in' });
          router.push('/dashboard');
          queryClient.invalidateQueries({ queryKey: ['betterAuth'] });
        },
        onError: (ctx) => {
          toast.add({ title: 'Invalid credentials, try again', description: ctx.error.message });
          form.reset();
        },
      }
    );
  }

  return (
    <Card
      className={cn(
        'mx-auto w-full gap-4 py-4 text-center selection:bg-transparent sm:w-4/5 md:w-3/5',
        'rounded-2xl border border-primary/20 bg-card/60 shadow-xl backdrop-blur-md',
        'transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10'
      )}
    >
      <CardHeader className="gap-1 pb-0">
        <CardTitle className="mb-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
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
        <CardDescription className="text-sm text-muted-foreground md:text-base">
          Sign in with Google & Github Social Logins
        </CardDescription>
        <div className="mx-auto flex w-60 justify-evenly py-1">
          <GitHubBtn />
          <GoogleBtn />
        </div>
      </CardHeader>

      <div className="mx-auto flex w-full items-center justify-center gap-2">
        <div className="h-px flex-1 bg-linear-to-r from-primary/30 to-violet-500/50"></div>
        <span className="text-xs font-medium text-muted-foreground">Or continue with Username</span>
        <div className="h-px flex-1 bg-linear-to-l from-primary/30 to-violet-500/50"></div>
      </div>

      <CardContent>
        <form id="form-rhf-demo" onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup className="gap-4 px-2 sm:px-10">
            <Controller
              name="username"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-1.5">
                  <FieldLabel htmlFor="form-rhf-demo-username">Username</FieldLabel>
                  <Input
                    {...field}
                    id="form-rhf-demo-username"
                    aria-invalid={fieldState.invalid}
                    placeholder="Enter your Username..."
                    autoComplete="off"
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} className="text-xs" />}
                </Field>
              )}
            />
            <Controller
              name="password"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="gap-1.5">
                  <FieldLabel htmlFor="form-rhf-demo-password">Password</FieldLabel>
                  <Input
                    {...field}
                    id="form-rhf-demo-password"
                    aria-invalid={fieldState.invalid}
                    placeholder="Enter your Password..."
                    autoComplete="off"
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} className="text-xs" />}
                </Field>
              )}
            />
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="mt-1 flex flex-col items-center justify-center border-t-transparent bg-inherit pt-0">
        <Field orientation="horizontal" className="flex justify-center gap-2">
          <Button
            className="rounded-xl border border-border/80 ring-0 hover:scale-102 active:scale-102"
            type="button"
            variant="outline"
            onClick={() => form.reset()}
          >
            <Undo2 className="group-hover:scale-105" />
          </Button>
          <Button
            type="submit"
            form="form-rhf-demo"
            variant={'default'}
            className="rounded-xl px-6 font-semibold shadow-md transition-all duration-300 hover:shadow-lg hover:shadow-primary/10 active:scale-95"
          >
            Submit
          </Button>
        </Field>
        <div className="mt-1 flex place-content-center place-items-center">
          <p className="text-sm text-muted-foreground">Don&apos;t have an account?</p>
          <Button
            className="-ml cursor-pointer hover:scale-102 hover:font-semibold active:scale-98 hover:text-primary"
            variant={'link'}
          >
            <Link href={'/sign-up'}>Sign Up</Link>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
