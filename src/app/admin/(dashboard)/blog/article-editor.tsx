"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { articleSchema, type ArticleInput } from "@/lib/validators";
import { saveArticle } from "@/lib/actions/admin";
import { slugify } from "@/lib/utils";
import { Field } from "@/app/admin/(dashboard)/settings/profile-form";
import { ImageUpload, useImageUploads } from "@/app/admin/_components/image-upload";

type ActionState = { ok: boolean; message: string; errors: Record<string, string> };

export type ArticleRecord = {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverUrl: string | null;
  tags: string; // comma-separated
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string | null; // datetime-local string
};

export function ArticleEditor({ article, adminBase }: {
  article?: ArticleRecord; adminBase: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({ ok: false, message: "", errors: {} });
  const [pending, startTransition] = useTransition();
  const { uploading, onUploadChange } = useImageUploads();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(articleSchema),
    defaultValues: article
      ? {
          title: article.title,
          slug: article.slug,
          excerpt: article.excerpt,
          content: article.content,
          coverUrl: article.coverUrl ?? "",
          tags: article.tags,
          status: article.status,
          publishedAt: article.publishedAt ?? "",
        }
      : {
          title: "",
          slug: "",
          excerpt: "",
          content: "",
          coverUrl: "",
          tags: "",
          status: "DRAFT" as const,
          publishedAt: "",
        },
  });

  const slug = watch("slug");

  const onSubmit = (values: ArticleInput) => {
    if (uploading) return;
    const fd = new FormData();
    fd.append("title", values.title);
    fd.append("slug", values.slug);
    fd.append("excerpt", values.excerpt);
    fd.append("content", values.content);
    fd.append("coverUrl", values.coverUrl ?? "");
    fd.append("tags", values.tags ?? "");
    fd.append("status", values.status);
    fd.append("publishedAt", values.publishedAt ?? "");
    if (article?.id) fd.append("id", article.id);

    startTransition(async () => {
      try {
        const result = await saveArticle({ ok: false, message: "", errors: {} }, fd);
        setState(result);
        if (result.ok && result.id && !article?.id) router.replace(`${adminBase}/blog/${result.id}`);
        else if (result.ok) router.refresh();
      } catch {
        setState({ ok: false, message: "Could not save. Check your connection and sign in again if needed.", errors: {} });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="card-dark space-y-5 p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Title *" error={state.errors?.title ?? errors.title?.message}>
            <input
              className="input-dark"
              {...register("title", {
                onBlur: (e) => {
                  if (!slug && e.target.value) {
                    setValue("slug", slugify(e.target.value), { shouldValidate: true });
                  }
                },
              })}
            />
          </Field>
          <Field label="Slug *" error={state.errors?.slug ?? errors.slug?.message}>
            <input className="input-dark" {...register("slug")} />
          </Field>
        </div>

        <Field label="Excerpt *" error={state.errors?.excerpt ?? errors.excerpt?.message}>
          <textarea rows={2} className="input-dark resize-y" {...register("excerpt")} />
        </Field>

        <Field label="Content (markdown) *" error={state.errors?.content ?? errors.content?.message}>
          <textarea rows={14} className="input-dark resize-y" {...register("content")} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Article cover image" error={state.errors?.coverUrl ?? errors.coverUrl?.message}>
            <ImageUpload label="Upload cover image" disabled={pending} onUploadChange={onUploadChange}
              previews={[watch("coverUrl")]}
              onUploaded={([url]) => setValue("coverUrl", url, { shouldDirty: true, shouldValidate: true })} />
            <input className="input-dark" readOnly={uploading} placeholder="Or enter an image URL" {...register("coverUrl")} />
          </Field>
          <Field label="Tags" hint="Comma-separated, max 12.">
            <input className="input-dark" placeholder="security, osint" {...register("tags")} />
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Status">
            <select className="input-dark" {...register("status")}>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>
          </Field>
          <Field label="Publish date" hint="Defaults to now on first publish." error={state.errors?.publishedAt ?? errors.publishedAt?.message}>
            <input type="datetime-local" className="input-dark" {...register("publishedAt")} />
          </Field>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending || uploading} className="btn-primary">
          <Save className="h-4 w-4" /> {pending ? "Saving..." : "Save article"}
        </button>
        {article?.id && <a href={`${adminBase}/blog/${article.id}/preview`} target="_blank" rel="noopener noreferrer" className="btn-ghost">Preview saved version</a>}
        {state.message && (
          <p role="status" aria-live="polite" className={`font-mono text-xs ${state.ok ? "text-accent" : "text-red-400"}`}>
            {state.ok ? "✓ " : "✗ "}
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
