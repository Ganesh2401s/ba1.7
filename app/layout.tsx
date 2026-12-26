import type { Metadata } from 'next';
import { Geist, Geist_Mono, Inter } from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';
import TanstackQueryProvider from '@/components/custom/tanstack-query-provider';
import AuthQueryProvider from '@/components/custom/auth-query-provider';
import { ThemeProvider } from '@/components/custom/theme-provider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Toaster } from '@/components/ui/toast';
import Navbar from '@/components/custom/navbar';
import Footer from '@/components/custom/footer';

const geistHeading = Geist({ subsets: ['latin'], variable: '--font-heading' });

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.BETTER_AUTH_URL ?? 'http://localhost:3000'),
  title: 'Next.js + Better-Auth Starter',
  description:
    'Production-ready starter template with Next.js 16, Better-Auth, Drizzle ORM, Neon PostgreSQL, and modern UI components.',
  openGraph: {
    title: 'Next.js + Better-Auth Starter',
    description:
      'Production-ready starter template with Next.js 16, Better-Auth, Drizzle ORM, Neon PostgreSQL, and modern UI components.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Next.js + Better-Auth Starter',
    description:
      'Production-ready starter template with Next.js 16, Better-Auth, Drizzle ORM, Neon PostgreSQL, and modern UI components.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={cn(
        'h-full',
        'antialiased',
        geistSans.variable,
        geistMono.variable,
        'font-sans',
        inter.variable,
        geistHeading.variable
      )}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-background text-foreground antialiased selection:bg-primary/20">
        <TanstackQueryProvider>
          <AuthQueryProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="system"
              enableSystem
              disableTransitionOnChange
            >
              <TooltipProvider>
                <div className="flex min-h-screen flex-col">
                  <Navbar />
                  <main className="flex-1">{children}</main>
                  <Footer />
                </div>
                <Toaster />
                <ReactQueryDevtools initialIsOpen={false} />
              </TooltipProvider>
            </ThemeProvider>
          </AuthQueryProvider>
        </TanstackQueryProvider>
      </body>
    </html>
  );
}

