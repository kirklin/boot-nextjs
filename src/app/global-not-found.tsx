import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import LocaleLayout from "./[locale]/layout";
import NotFoundPage from "./[locale]/not-found";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("NotFound");
  return { title: `${t("title")} - Boot Next.js App` };
}

/**
 * Answers every address that matches no route. The server sends the finished
 * page, while calling `notFound()` in a catch-all route sends an empty one that
 * stays white until the scripts have run.
 */
export default async function GlobalNotFound() {
  const locale = await getLocale();

  return (
    <LocaleLayout params={Promise.resolve({ locale })}>
      <NotFoundPage />
    </LocaleLayout>
  );
}
