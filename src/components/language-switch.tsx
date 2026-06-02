"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Languages } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { getCopy } from "@/i18n/copy";
import {
  getLocaleLabel,
  getOppositeLocale,
  localizePath,
  type Locale,
} from "@/i18n/locale";
import { cn } from "@/lib/utils";

interface Props {
  locale: Locale;
  variant?: "ghost" | "outline";
}

export function LanguageSwitch({ locale, variant = "ghost" }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const targetLocale = getOppositeLocale(locale);
  const search = searchParams.toString();
  const href = localizePath(
    targetLocale,
    `${pathname}${search ? `?${search}` : ""}`
  );
  const copy = getCopy(locale);

  return (
    <Link
      href={href}
      aria-label={copy.common.languageSwitch}
      className={cn(buttonVariants({ variant, size: "sm" }))}
    >
      <Languages className="mr-2 h-4 w-4" />
      {getLocaleLabel(targetLocale)}
    </Link>
  );
}
