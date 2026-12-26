"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, Terminal } from "lucide-react";

export default function Footer() {
  const pathname = usePathname();

  // Hide footer on auth pages
  if (pathname.startsWith('/sign-in') || pathname.startsWith('/sign-up') || pathname.startsWith('/verify-email')) {
    return null;
  }

  return (
    <footer className="border-t border-border/40 bg-background/50 backdrop-blur-sm mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          {/* Brand and Description */}
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Next<span className="text-primary font-bold">Auth</span>
            </span>
            <span className="text-xs text-muted-foreground">
              — Modern Next.js 16 Starter
            </span>
          </div>

          {/* Quick links & badges */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-muted-foreground">
            <Link
              href="/dashboard"
              className="transition-colors hover:text-foreground"
            >
              Dashboard
            </Link>
            <span>•</span>
            <Link
              href="/#features"
              className="transition-colors hover:text-foreground"
            >
              Features
            </Link>
            <span>•</span>
            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground">
              <Terminal className="size-3" />
              BetterAuth + Drizzle
            </span>
          </div>

          {/* Copyright */}
          <p className="text-xs text-muted-foreground">
            Built with care. Ready for your next project.
          </p>
        </div>
      </div>
    </footer>
  );
}
