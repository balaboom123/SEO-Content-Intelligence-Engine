import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { headers } from "next/headers";

import { getCopy } from "@/i18n/copy";
import { getHtmlLang, normalizeLocale } from "@/i18n/locale";

import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SEO Content Intelligence Engine",
  description:
    "Automated SEO competitor analysis with entity extraction and clustering",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headerList = await headers();
  const locale = normalizeLocale(headerList.get("x-locale") ?? undefined);
  const copy = getCopy(locale);

  return (
    <html lang={getHtmlLang(locale)}>
      <head>
        <title>{copy.meta.title}</title>
        <meta name="description" content={copy.meta.description} />
      </head>
      <body className={inter.className}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
