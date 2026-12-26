import type { Metadata } from "next";
import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { FlutedGlass } from "~/components/fluted-glass";
import { LanguageSwitcher } from "~/components/language-switcher";
import { ModeToggle } from "~/components/theme-toggle";
import { Link } from "~/lib/i18n/navigation";

// Auth pages have no SEO value — keep them out of search indexes.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AuthLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Enable static rendering
  setRequestLocale(locale);

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col px-5 pb-10 sm:px-8">
        <header className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 transition-opacity hover:opacity-70">
            <Image src="/favicon.ico" alt="" width={22} height={22} className="rounded-full" />
            <span className="text-[15px] font-semibold tracking-tight">Boot Next.js</span>
          </Link>
          <div className="flex items-center gap-0.5">
            <LanguageSwitcher />
            <ModeToggle />
          </div>
        </header>
        {/* Hung from a fixed height instead of centered, so the heading stays put when the form gets longer. */}
        <main className="mx-auto w-full max-w-[22.5rem] pt-[clamp(2rem,14dvh,9rem)]">{children}</main>
      </div>

      <div className="sticky top-2 m-2 hidden h-[calc(100dvh-1rem)] overflow-hidden rounded-[28px] bg-[#f2f4f7] lg:block dark:bg-[#16307a]">
        <FlutedGlass />
      </div>
    </div>
  );
}
