"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { LanguageSwitch } from "@/components/language-switch";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getCopy } from "@/i18n/copy";
import { normalizeLocale } from "@/i18n/locale";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const params = useParams<{ locale: string }>();
  const locale = normalizeLocale(params.locale);
  const copy = getCopy(locale);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/${locale}/dashboard`,
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    setConfirmationSent(true);
    setLoading(false);
  }

  if (confirmationSent) {
    return (
      <div className="min-h-screen bg-slate-50 px-4">
        <div className="container mx-auto flex justify-end py-6">
          <LanguageSwitch locale={locale} variant="outline" />
        </div>
        <div className="flex items-center justify-center">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="text-2xl">
                {copy.auth.emailSentTitle}
              </CardTitle>
              <CardDescription>
                {copy.auth.emailSentDescription.replace("{email}", email)}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href={`/${locale}/login`}>
                <Button variant="outline" className="w-full">
                  {copy.auth.backToLogin}
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4">
      <div className="container mx-auto flex justify-end py-6">
        <LanguageSwitch locale={locale} variant="outline" />
      </div>
      <div className="flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl">{copy.auth.signupTitle}</CardTitle>
            <CardDescription>{copy.auth.signupDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">{copy.common.email}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{copy.common.password}</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder={copy.auth.passwordPlaceholder}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? copy.auth.signupPending : copy.common.signUp}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              {copy.auth.hasAccount}{" "}
              <Link
                href={`/${locale}/login`}
                className="text-blue-600 hover:underline"
              >
                {copy.common.signIn}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
