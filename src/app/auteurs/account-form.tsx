"use client";

import { useState, type FormEvent } from "react";
import { signIn, signOut } from "next-auth/react";
import type { Locale } from "@/lib/preferences";
import { registerAuthor } from "@/lib/actions/authors";
import { authorCopy } from "./copy";

export function AuthorAccountForm({ locale, base }: { locale: Locale; base: string }) {
  const copy = authorCopy(locale);
  const [registering, setRegistering] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      if (registering) {
        const response = await registerAuthor(data);
        if (response !== "registered") {
          setError({ invalid: copy.invalidAccount, exists: copy.accountExists, limited: copy.limited }[response]);
          return;
        }
      }
      const response = await signIn("credentials", {
        portal: "author", redirect: false,
        email: data.get("email"), password: data.get("password"),
      });
      if (response?.ok && !response.error) {
        window.location.assign(base);
      } else {
        if (registering) setRegistering(false);
        setError(copy.loginFailed);
      }
    } catch {
      setError(copy.error);
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} className="card-dark mt-8 max-w-lg space-y-5 p-6">
      <h2 className="font-mono text-xl text-zinc-100">{registering ? copy.register : copy.signIn}</h2>
      {registering && <label className="block">
        <span className="label-dark">{copy.name}</span>
        <input name="name" className="input-dark" autoComplete="nickname" required minLength={2} maxLength={80} />
      </label>}
      <label className="block">
        <span className="label-dark">{copy.email}</span>
        <input name="email" type="email" className="input-dark" autoComplete="email" required maxLength={160} />
      </label>
      <label className="block">
        <span className="label-dark">{copy.password}</span>
        <input name="password" type="password" className="input-dark" required minLength={registering ? 12 : undefined}
          maxLength={72} autoComplete={registering ? "new-password" : "current-password"} />
        {registering && <span className="mt-2 block text-xs text-zinc-400">{copy.passwordHint}</span>}
      </label>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary" disabled={pending}>{pending ? copy.busy : registering ? copy.register : copy.signIn}</button>
        <button type="button" className="btn-ghost" disabled={pending} onClick={() => { setRegistering(!registering); setError(""); }}>
          {registering ? copy.signIn : copy.register}
        </button>
      </div>
    </form>
  );
}

export function AuthorSignOut({ locale, base }: { locale: Locale; base: string }) {
  return <button type="button" className="btn-ghost" onClick={() => void signOut({ callbackUrl: base })}>{authorCopy(locale).signOut}</button>;
}
