import { getTranslations } from "next-intl/server";
import { FlutedGlass } from "~/components/fluted-glass";
import { Button } from "~/components/ui/button";
import { Link } from "~/lib/i18n/navigation";

export default async function NotFoundPage() {
  const t = await getTranslations("NotFound");

  return (
    <main className="flex min-h-dvh flex-col p-2">
      <div className="relative min-h-64 flex-1 overflow-hidden rounded-[28px] bg-[#f2f4f7] dark:bg-[#16307a]">
        {/* Covered by the picture, which shows the same number. */}
        <p className="absolute inset-0 grid place-items-center text-[25vmin] font-semibold">404</p>
        <FlutedGlass picture="notFound" />
      </div>
      <div className="flex flex-col gap-6 px-3 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h1 className="text-[1.75rem]/tight font-semibold tracking-[-0.02em] [&:lang(zh)]:tracking-normal">{t("title")}</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">{t("description")}</p>
        </div>
        <Button asChild className="h-11 rounded-full px-6 text-[15px]">
          <Link href="/">{t("backHome")}</Link>
        </Button>
      </div>
    </main>
  );
}
