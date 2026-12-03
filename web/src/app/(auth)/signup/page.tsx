"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorText, Field } from "@/components/common";
import { Turnstile, turnstileEnabled } from "@/components/Turnstile";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/input";
import { ApiError, errorMessage, setTokens, signup } from "@/lib/api";
import { PHONE_RE } from "@/lib/format";
import { useNextPath } from "@/lib/hooks";

export default function SignupPage() {
  const router = useRouter();
  const next = useNextPath();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  // Bump to re-render a fresh Turnstile widget after a failed submit.
  const [widgetKey, setWidgetKey] = useState(0);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const phone = form.phone.replace(/[\s()-]/g, "");
    if (!PHONE_RE.test(phone)) {
      setError("Enter your mobile number with country code, e.g. +919876543210.");
      return;
    }
    if (turnstileEnabled && !token) {
      setError("Please complete the “I'm human” check below.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await signup({ ...form, phone, turnstileToken: token ?? undefined });
      setTokens(res.accessToken, res.refreshToken);
      router.push(next ?? "/needs");
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? "Couldn't create that account. Try signing in instead."
          : errorMessage(err),
      );
      // The token was spent; reset the widget for another try.
      setToken(null);
      setWidgetKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-lg font-semibold">Create your account</h1>
      <p className="mb-5 text-sm text-fg-muted">One account to post a need or help someone on your flight.</p>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Your name" htmlFor="name">
          <Input id="name" required autoComplete="name" value={form.name} onChange={set("name")} />
        </Field>
        <Field label="Email" htmlFor="email">
          <Input id="email" type="email" required autoComplete="email" value={form.email} onChange={set("email")} />
        </Field>
        <Field label="Mobile number" htmlFor="phone" hint="With country code, e.g. +91 or +1.">
          <Input id="phone" type="tel" required autoComplete="tel" inputMode="tel" value={form.phone} onChange={set("phone")} />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 10 characters.">
          <PasswordInput
            id="password"
            required
            minLength={10}
            autoComplete="new-password"
            value={form.password}
            onChange={set("password")}
          />
        </Field>
        <Turnstile key={widgetKey} action="signup" onToken={setToken} />
        <ErrorText>{error}</ErrorText>
        <p className="text-xs text-fg-muted">
          By creating an account you confirm you&apos;re 18 or over and agree to the{" "}
          <Link href="/terms" className="underline hover:text-fg">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline hover:text-fg">
            Privacy Policy
          </Link>
          .
        </p>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null} Create account
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-fg-muted">
        Already have an account?{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-medium text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
