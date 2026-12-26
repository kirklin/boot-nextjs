import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthForm } from "~/components/auth/auth-form";
import { createAlternates } from "~/lib/utils";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Auth" });

  return {
    title: `${t("signIn")} - Boot Next.js App`,
    alternates: createAlternates("/sign-in", locale),
  };
}

export default async function SignInPage({ params }: PageProps) {
  const { locale } = await params;
  // Enable static rendering
  setRequestLocale(locale);

  return <AuthForm mode="sign-in" />;
}
