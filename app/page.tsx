"use client";

import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  LayoutDashboard,
  Database,
  Lock,
  Palette,
  CheckCircle2,
  Code2,
  ListTodo,
} from "lucide-react";
import { useAuthInfo } from "@/components/custom/auth-query-provider";
import UserAvatar from "@/components/custom/user-avatar";
import SignOutBtn from "@/components/custom/sign-out";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Home() {
  const auth = useAuthInfo();
  const user = auth?.data?.user;
  const session = auth?.data?.session;
  const isAdmin = (user as { role?: string })?.role === "admin";

  const features = [
    {
      icon: Lock,
      title: "Better-Auth Authentication",
      description:
        "Full-featured authentication with email & password, OTP verification, social OAuth providers, and secure session management.",
      badge: "Auth Ready",
    },
    {
      icon: Database,
      title: "Drizzle ORM & Database",
      description:
        "Type-safe SQL schemas, rapid migrations, and automated seeding scripts configured out of the box.",
      badge: "Type-Safe",
    },
    {
      icon: Palette,
      title: "Modern UI & Dark Mode",
      description:
        "Tailwind CSS v4, Base UI components, smooth themes with next-themes, and fluid micro-animations.",
      badge: "Tailwind v4",
    },
    {
      icon: ShieldCheck,
      title: "Role-Based Access Control",
      description:
        "Built-in user roles, admin management dashboards, user impersonation, and protected route handlers.",
      badge: "RBAC",
    },
  ];

  const quickLinks = [
    {
      title: "PostgreSQL Todos App",
      description: "Tasks & workflows powered by Postgres functions, views, triggers & GIN indexes.",
      href: "/todos",
      icon: ListTodo,
    },
    {
      title: "User Dashboard",
      description: "View user profile details and current active session data.",
      href: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: "Admin Control Center",
      description: "Manage registered users, update permissions, and view status.",
      href: "/admin",
      icon: ShieldCheck,
    },
    {
      title: "Sign In Portal",
      description: "Access account with credentials, OTP, or OAuth providers.",
      href: "/sign-in",
      icon: Lock,
    },
    {
      title: "Account Registration",
      description: "Create a new user account with validated form controls.",
      href: "/sign-up",
      icon: Sparkles,
    },
  ];

  return (
    <div className="relative isolate overflow-hidden">
      {/* Background Subtle Gradient Glow */}
      <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80">
        <div
          style={{
            clipPath:
              "polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)",
          }}
          className="relative left-[calc(50%-11rem)] aspect-1155/678 w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-linear-to-tr from-primary/30 to-violet-500/20 opacity-40 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]"
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
        {/* Hero Section */}
        <div className="mx-auto max-w-3xl text-center">
          {/* Eyebrow Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/80 px-3.5 py-1 text-xs font-semibold shadow-xs backdrop-blur-md">
            <span className="flex size-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-muted-foreground">Next.js 16 + BetterAuth + Drizzle</span>
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl sm:leading-[1.15]">
            Modern Starter Template for{" "}
            <span className="from-primary via-violet-600 to-indigo-600 bg-linear-to-r bg-clip-text text-transparent">
              Your Next Project
            </span>
          </h1>

          <p className="mt-6 text-base text-muted-foreground sm:text-lg sm:leading-8">
            Pre-configured with authentication, user management, Drizzle ORM, dark mode,
            and modern UI components ready for fast prototyping and production.
          </p>

          {/* Quick CTA Actions */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {session && user ? (
              <>
                <Link
                  href="/dashboard"
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "rounded-xl px-6 font-semibold shadow-md"
                  )}
                >
                  <LayoutDashboard data-icon="inline-start" />
                  Go to Dashboard
                  <ArrowRight data-icon="inline-end" />
                </Link>

                {isAdmin && (
                  <Link
                    href="/admin"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "rounded-xl px-5 font-medium"
                    )}
                  >
                    <ShieldCheck data-icon="inline-start" />
                    Admin Center
                  </Link>
                )}

                <Link
                  href="/todos"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "rounded-xl px-5 font-semibold gap-2 border-primary/30 bg-primary/5 text-primary hover:bg-primary/10"
                  )}
                >
                  <ListTodo className="size-4" />
                  Postgres Todos
                </Link>

                <SignOutBtn
                  variant="outline"
                  size="lg"
                  className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10"
                  label="Sign Out"
                />
              </>
            ) : (
              <>
                <Link
                  href="/todos"
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "rounded-xl px-6 font-semibold shadow-md gap-2"
                  )}
                >
                  <ListTodo className="size-4" />
                  Explore Postgres Todos
                  <ArrowRight className="size-4" />
                </Link>

                <Link
                  href="/sign-up"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "rounded-xl px-6 font-semibold"
                  )}
                >
                  Get Started
                </Link>

                <Link
                  href="/sign-in"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "rounded-xl px-6 font-medium"
                  )}
                >
                  Sign In to Account
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Live User Status Card (When Logged In) */}
        {session && user && (
          <div className="mx-auto mt-12 max-w-2xl rounded-2xl border border-primary/20 bg-card/60 p-6 shadow-xl backdrop-blur-md">
            <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
              <div className="flex items-center gap-4">
                <UserAvatar size="lg" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-foreground">
                      {user.name || user.username}
                    </h2>
                    {isAdmin && (
                      <Badge variant="default" className="text-[10px]">
                        Admin
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground/80 font-mono">
                    Session active • {user.username ? `@${user.username}` : "Logged In"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "rounded-xl"
                  )}
                >
                  View Profile
                </Link>
                <SignOutBtn
                  size="sm"
                  variant="destructive"
                  className="rounded-xl"
                  label="Sign Out"
                />
              </div>
            </div>
          </div>
        )}

        {/* Features Grid */}
        <div id="features" className="mt-20 sm:mt-28">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-xs font-semibold tracking-wider text-primary uppercase">
              Core Capabilities
            </h2>
            <p className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Everything you need to launch
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="group relative flex flex-col justify-between rounded-2xl border border-border/60 bg-card/50 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-border hover:shadow-lg hover:shadow-primary/5 backdrop-blur-xs"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="size-5" />
                      </div>
                      <Badge variant="secondary" className="text-[10px]">
                        {feature.badge}
                      </Badge>
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-foreground">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Starter Routes Directory */}
        <div className="mt-20 sm:mt-28">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-xs font-semibold tracking-wider text-primary uppercase">
              Quick Navigation
            </h2>
            <p className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Pre-built Project Routes
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {quickLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.title}
                  href={link.href}
                  className="group flex flex-col rounded-2xl border border-border/60 bg-card/40 p-5 transition-all duration-200 hover:border-primary/40 hover:bg-card/80 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </div>
                    <ArrowRight className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-foreground" />
                  </div>
                  <h4 className="mt-3 text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                    {link.title}
                  </h4>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {link.description}
                  </p>
                  <span className="mt-3 font-mono text-[11px] text-muted-foreground/70">
                    {link.href}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Tech Stack Summary Checklist */}
        <div className="mx-auto mt-20 max-w-4xl rounded-2xl border border-border/60 bg-muted/20 p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-2">
                <Code2 className="size-5 text-primary" />
                <h3 className="text-lg font-bold text-foreground">
                  Ready to start building?
                </h3>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Edit <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">app/page.tsx</code> or create new routes inside <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">app/</code> to build your application.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="flex items-center gap-1 rounded-lg border border-border/80 bg-background px-2.5 py-1 text-muted-foreground">
                <CheckCircle2 className="size-3.5 text-primary" /> Next.js 16
              </span>
              <span className="flex items-center gap-1 rounded-lg border border-border/80 bg-background px-2.5 py-1 text-muted-foreground">
                <CheckCircle2 className="size-3.5 text-primary" /> Better-Auth
              </span>
              <span className="flex items-center gap-1 rounded-lg border border-border/80 bg-background px-2.5 py-1 text-muted-foreground">
                <CheckCircle2 className="size-3.5 text-primary" /> Drizzle ORM
              </span>
              <span className="flex items-center gap-1 rounded-lg border border-border/80 bg-background px-2.5 py-1 text-muted-foreground">
                <CheckCircle2 className="size-3.5 text-primary" /> Tailwind CSS v4
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
