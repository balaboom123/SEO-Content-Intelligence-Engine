export const locales = ["en", "zh"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "zh";

export function isLocale(value: string | undefined): value is Locale {
  return locales.includes(value as Locale);
}

export function normalizeLocale(value: string | undefined): Locale {
  return isLocale(value) ? value : defaultLocale;
}

export function removeLocaleFromPath(path: string): string {
  const [pathname, search = ""] = path.split("?");
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length > 0 && isLocale(segments[0])) {
    const nextPath = `/${segments.slice(1).join("/")}`;
    const normalizedPath = nextPath === "/" ? "/" : nextPath.replace(/\/$/, "");
    return search ? `${normalizedPath}?${search}` : normalizedPath;
  }

  return path || "/";
}

export function localizePath(locale: Locale, path: string): string {
  const strippedPath = removeLocaleFromPath(path);
  const [pathname, search = ""] = strippedPath.split("?");
  const normalizedPath = pathname === "/" ? "" : pathname;
  const localizedPath = `/${locale}${normalizedPath}`;

  return search ? `${localizedPath}?${search}` : localizedPath;
}

export function getOppositeLocale(locale: Locale): Locale {
  return locale === "en" ? "zh" : "en";
}

export function getLocaleLabel(locale: Locale): string {
  return locale === "en" ? "English" : "中文";
}

export function getHtmlLang(locale: Locale): string {
  return locale === "zh" ? "zh-TW" : "en";
}
