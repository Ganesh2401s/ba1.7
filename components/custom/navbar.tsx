"use client";

import Link from "next/link";
import { HeartPulse } from "lucide-react";
import { ThemeToggleDropdown } from "./theme-dropdown";
import NavbarAuthActions from "./navbar-auth-actions";

export default function Navbar() {
  const navLinks = [
    { id: 1, name: "Home", href: "/" },
    { id: 2, name: "Features", href: "#features" },
    { id: 3, name: "How It Works", href: "#how-it-works" },
    { id: 4, name: "Dashboard", href: "/dashboard" },
  ];

  return (
    <header className="border-border/40 bg-background/70 fixed top-0 right-0 left-0 z-50 border-b backdrop-blur-md transition-all duration-300">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/" className="group flex items-center gap-2 transition-all">
          <div className="bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground flex h-10 w-10 items-center justify-center rounded-xl shadow-sm transition-all duration-300">
            <HeartPulse className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
          </div>
          <span className="from-primary bg-linear-to-r to-violet-600 bg-clip-text text-xl font-bold text-transparent">
            MediXcare
          </span>
        </Link>

        <nav className="hidden md:block">
          <ul className="flex items-center gap-6">
            {navLinks.map((link) => (
              <li key={link.id}>
                <Link
                  href={link.href}
                  className="text-muted-foreground hover:text-foreground text-sm font-medium transition-colors duration-200"
                >
                  {link.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3 md:gap-4">
          <ThemeToggleDropdown />
          <NavbarAuthActions />
        </div>
      </div>
    </header>
  );
}
