import Link from "next/link";
import { BarChart3, Search, Share2 } from "lucide-react";

import { LanguageSwitch } from "@/components/language-switch";
import { Button } from "@/components/ui/button";
import { getCopy } from "@/i18n/copy";
import { isLocale, type Locale } from "@/i18n/locale";
import { notFound } from "next/navigation";

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const copy = getCopy(locale as Locale);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="container mx-auto flex items-center justify-between px-4 py-6">
        <h1 className="text-xl font-bold">{copy.common.appName}</h1>
        <div className="flex gap-3">
          <LanguageSwitch locale={locale} />
          <Link href={`/${locale}/login`}>
            <Button variant="ghost">{copy.common.signIn}</Button>
          </Link>
          <Link href={`/${locale}/signup`}>
            <Button>{copy.common.signUp}</Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-20 text-center">
        <h2 className="mb-6 text-5xl font-bold tracking-tight">
          {copy.landing.heading}
        </h2>
        <p className="mx-auto mb-10 max-w-2xl text-xl text-muted-foreground">
          {copy.landing.description}
        </p>
        <Link href={`/${locale}/signup`}>
          <Button size="lg" className="px-8 py-6 text-lg">
            {copy.landing.cta}
          </Button>
        </Link>

        <div className="mt-20 grid gap-8 text-left md:grid-cols-3">
          <div className="rounded-lg border bg-white p-6">
            <Search className="mb-4 h-10 w-10 text-blue-600" />
            <h3 className="mb-2 text-lg font-semibold">
              {copy.landing.features[0].title}
            </h3>
            <p className="text-muted-foreground">
              {copy.landing.features[0].description}
            </p>
          </div>
          <div className="rounded-lg border bg-white p-6">
            <BarChart3 className="mb-4 h-10 w-10 text-green-600" />
            <h3 className="mb-2 text-lg font-semibold">
              {copy.landing.features[1].title}
            </h3>
            <p className="text-muted-foreground">
              {copy.landing.features[1].description}
            </p>
          </div>
          <div className="rounded-lg border bg-white p-6">
            <Share2 className="mb-4 h-10 w-10 text-purple-600" />
            <h3 className="mb-2 text-lg font-semibold">
              {copy.landing.features[2].title}
            </h3>
            <p className="text-muted-foreground">
              {copy.landing.features[2].description}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
