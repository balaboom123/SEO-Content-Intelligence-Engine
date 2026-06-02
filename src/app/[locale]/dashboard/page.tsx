import { notFound } from "next/navigation";

import { KeywordInput } from "@/components/keyword-input";
import { SearchHistory } from "@/components/search-history";
import { getCopy } from "@/i18n/copy";
import { isLocale } from "@/i18n/locale";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const copy = getCopy(locale);

  return (
    <div className="space-y-10">
      <section>
        <h2 className="mb-4 text-2xl font-bold">{copy.dashboard.newAnalysis}</h2>
        <KeywordInput locale={locale} />
      </section>
      <section>
        <h2 className="mb-4 text-2xl font-bold">{copy.dashboard.searchHistory}</h2>
        <SearchHistory locale={locale} />
      </section>
    </div>
  );
}
