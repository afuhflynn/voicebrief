"use client";

import { AudioLines, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { signIn, twoFactorAuthClient } from "@/lib/auth-client";
import { safeRedirectPath } from "@/lib/utils";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = safeRedirectPath(
    searchParams.get("redirect"),
    "/dashboard",
  );
  const signUpHref =
    redirectTo === "/dashboard"
      ? "/sign-up"
      : `/sign-up?redirect=${encodeURIComponent(redirectTo)}`;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needsTwoFactor, setNeedsTwoFactor] = useState(
    () => searchParams.get("twoFactor") === "1",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        setError(result.error.message ?? "Invalid email or password.");
        return;
      }

      if (
        (result.data as { twoFactorRedirect?: boolean } | null)
          ?.twoFactorRedirect
      ) {
        setNeedsTwoFactor(true);
        return;
      }

      router.push(redirectTo);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Sign in failed. Ensure Convex & Better Auth env vars are configured.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyTwoFactor(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await twoFactorAuthClient.verifyTotp({
        code: totpCode.trim(),
      });
      if (result.error) {
        setError(result.error.message ?? "Invalid authenticator code.");
        return;
      }
      router.push(redirectTo);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Two-factor verification failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
          <AudioLines className="h-4 w-4" />
        </span>
        <span className="font-serif text-xl font-medium tracking-tight">
          VoiceBrief
        </span>
      </Link>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="font-serif text-2xl font-normal">
            {needsTwoFactor
              ? "Verify two-factor code"
              : "Sign in to your workspace"}
          </CardTitle>
          <CardDescription>
            {needsTwoFactor
              ? "Enter the 6-digit code from your authenticator app."
              : "Access shared team transcripts, decisions, and recordings."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {needsTwoFactor ? (
            <form onSubmit={handleVerifyTwoFactor} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="totp-code">Authenticator code</Label>
                <div className="relative">
                  <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
                  <Input
                    id="totp-code"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="123456"
                    inputMode="numeric"
                    className="pl-9 font-mono tracking-widest"
                    required
                  />
                </div>
              </div>
              {error ? (
                <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </p>
              ) : null}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Verifying..." : "Verify & continue"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              {error ? (
                <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </p>
              ) : null}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in..." : "Sign in"}
              </Button>
            </form>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
            <Link href="/demo" className="hover:text-foreground">
              Try sample demo
            </Link>
            <span>
              New here?{" "}
              <Link
                href={signUpHref}
                className="font-medium text-primary hover:underline"
              >
                Create account
              </Link>
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading sign in...
        </div>
      }
    >
      <SignInForm />
    </Suspense>
  );
}
