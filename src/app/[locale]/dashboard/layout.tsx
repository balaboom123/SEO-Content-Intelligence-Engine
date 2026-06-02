"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";

import { LanguageSwitch } from "@/components/language-switch";
import { Button } from "@/components/ui/button";
import { getCopy } from "@/i18n/copy";
import { normalizeLocale } from "@/i18n/locale";
import { createClient } from "@/lib/supabase/client";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams<{ locale: string }>();
  const locale = normalizeLocale(params.locale);
  const copy = getCopy(locale);
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user: currentUser } }) => {
      if (!currentUser) {
        router.push(`/${locale}/login`);
      } else {
        setUser(currentUser);
      }
    });
  }, [locale, router]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push(`/${locale}/login`);
    router.refresh();
  }

  if (!user) return null;

  const emailVerified = !!user.email_confirmed_at;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <h1
            className="cursor-pointer text-xl font-bold"
            onClick={() => router.push(`/${locale}/dashboard`)}
          >
            {copy.common.appName}
          </h1>
          <div className="flex items-center gap-4">
            <LanguageSwitch locale={locale} variant="outline" />
            <span className="text-sm text-muted-foreground">{user.email}</span>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              {copy.common.signOut}
            </Button>
          </div>
        </div>
      </header>
      {!emailVerified && (
        <div className="border-b border-yellow-200 bg-yellow-50 px-4 py-3 text-center text-sm text-yellow-800">
          {copy.common.confirmEmailNotice}
        </div>
      )}
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
