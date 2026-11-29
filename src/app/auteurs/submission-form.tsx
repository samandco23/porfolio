"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { saveAuthorArticle } from "@/lib/actions/authors";
import type { Locale } from "@/lib/preferences";
import { authorCopy } from "./copy";

type Draft = { id: string; title: string; excerpt: string; content: string; tags: string };

export function SubmissionForm({ draft, locale, base }: { draft?: Draft; locale: Locale; base: string }) {
  const copy = authorCopy(locale);
  const router = useRouter();
  const fieldId = useId();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    if (!data.has("intent")) data.set("intent", "draft");
    setPending(true);
    setMessage("");
    try {
      const result = await saveAuthorArticle(data);
      if (result.code === "submitted") {
        router.replace(`${base}?result=submitted`);
      } else if (result.code === "saved") {
        if (!draft) router.replace(`${base}?article=${result.id}&result=saved`);
        else setMessage(copy.saved);
      } else {
        setMessage({
          unauthorized: copy.loginFailed, incomplete: copy.incomplete, invalid: copy.invalid,
          unavailable: copy.unavailable, limited: copy.limited,
        }[result.code]);
      }
    } catch {
      setMessage(copy.error);
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" className="card-dark space-y-5 p-6" onSubmit={submit}>
      {draft && <input type="hidden" name="id" value={draft.id} />}
      <label className="block"><span className="label-dark">{copy.title}</span>
        <input name="title" className="input-dark" required minLength={2} maxLength={160} defaultValue={draft?.title} />
      </label>
      <div>
        <label htmlFor={`${fieldId}-excerpt`} className="label-dark">{copy.excerpt}</label>
        <textarea id={`${fieldId}-excerpt`} name="excerpt" className="input-dark resize-y" rows={3} maxLength={400} defaultValue={draft?.excerpt} />
      </div>
      <div>
        <label htmlFor={`${fieldId}-content`} className="label-dark">{copy.content}</label>
        <textarea id={`${fieldId}-content`} name="content" className="input-dark resize-y" rows={14} maxLength={60000} defaultValue={draft?.content} />
      </div>
      <label className="block"><span className="label-dark">{copy.tags}</span>
        <input name="tags" className="input-dark" maxLength={480} defaultValue={draft?.tags} />
      </label>
      {message && <p role="status" className="text-sm text-zinc-300">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <button name="intent" value="draft" type="submit" className="btn-ghost" disabled={pending}>{copy.draft}</button>
        <button name="intent" value="submit" type="submit" className="btn-primary" disabled={pending}>{pending ? copy.saving : copy.submit}</button>
      </div>
    </form>
  );
}
