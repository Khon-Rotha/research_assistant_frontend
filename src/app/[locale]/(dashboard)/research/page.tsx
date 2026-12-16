import { redirect } from "@/i18n/navigation";
import { DEFAULT_LOCALE, isSupportedLocale } from "@/i18n/routing";

export default async function ResearchIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale = isSupportedLocale(locale) ? locale : DEFAULT_LOCALE;
  redirect({ href: "/research/new", locale: safeLocale });
}
