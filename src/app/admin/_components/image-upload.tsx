"use client";

import { useId, useState } from "react";
import { Upload } from "lucide-react";
import Image from "next/image";
import { ALLOWED_IMAGE_TYPES, canOptimizeImage, MAX_IMAGE_BYTES } from "@/lib/media";
import { imageSource } from "@/lib/project-content";

export function useImageUploads() {
  const [uploadCount, setUploadCount] = useState(0);
  return {
    uploading: uploadCount > 0,
    onUploadChange: (active: boolean) => setUploadCount((count) => count + (active ? 1 : -1)),
  };
}

export function ImageUpload({ disabled, onUploadChange, onUploaded, label, availableFiles, previews = [] }: {
  disabled: boolean;
  onUploadChange: (active: boolean) => void;
  onUploaded: (urls: string[]) => void;
  label: string;
  availableFiles?: number;
  previews?: string[];
}) {
  const id = useId();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [failures, setFailures] = useState<{ name: string; reason: string }[]>([]);
  const multiple = availableFiles !== undefined;
  const previewSources = previews.flatMap((source) => {
    const parsed = imageSource.safeParse(source);
    return parsed.success ? [parsed.data] : [];
  });

  async function upload(files: File[]) {
    if (!files.length || pending || disabled) return;
    setFailures([]);
    const maxFiles = availableFiles ?? 1;
    if (files.length > maxFiles) {
      setMessage(`Select up to ${maxFiles} ${maxFiles === 1 ? "image" : "images"} for the remaining space.`);
      return;
    }
    setPending(true);
    onUploadChange(true);
    const urls: string[] = [];
    const failed: typeof failures = [];
    try {
      for (const [index, file] of files.entries()) {
        setMessage(`Uploading image ${index + 1} of ${files.length}…`);
        try {
          if (!file.size || file.size > MAX_IMAGE_BYTES) throw new Error("Choose an image up to 4 MB.");
          const data = new FormData();
          data.set("file", file);
          const response = await fetch("/api/admin/upload", { method: "POST", body: data });
          const result = await response.json().catch(() => null);
          if (!response.ok || typeof result?.url !== "string") {
            throw new Error(result?.error || "Upload failed. Please try again.");
          }
          urls.push(result.url);
        } catch (error) {
          failed.push({ name: file.name, reason: error instanceof Error ? error.message : "Please try again." });
        }
      }
      if (urls.length) onUploaded(urls);
      const uploaded = `${urls.length} ${urls.length === 1 ? "image" : "images"} uploaded.`;
      const failedCount = failed.length ? ` ${failed.length} failed.` : "";
      setMessage(urls.length ? `${uploaded}${failedCount} Save your changes to attach ${urls.length === 1 ? "it" : "them"}.` : "Upload failed.");
      setFailures(failed);
    } finally {
      setPending(false);
      onUploadChange(false);
    }
  }

  return (
    <div className="my-2 space-y-2 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
      {availableFiles === 0 ? <p className="font-mono text-xs text-zinc-400">Image limit reached. Remove an image to add another.</p> : <>
        <label htmlFor={id} className="btn-ghost cursor-pointer text-xs">
          <Upload aria-hidden="true" className="h-3.5 w-3.5" /> {label}
        </label>
        <input id={id} type="file" accept={ALLOWED_IMAGE_TYPES.join(",")} multiple={multiple} disabled={pending || disabled}
          className="sr-only" aria-describedby={`${id}-formats`} onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = "";
            void upload(files);
          }} />
      </>}
      <p id={`${id}-formats`} className="font-mono text-[11px] text-zinc-500">JPEG, PNG, WebP or AVIF · up to 4 MB</p>
      <p role="status" aria-live="polite" className="font-mono text-xs text-zinc-300">{message}</p>
      {failures.length > 0 && <ul className="space-y-1 break-words font-mono text-xs text-red-400">
        {failures.map(({ name, reason }, index) => <li key={`${name}-${index}`}>{name} · {reason}</li>)}
      </ul>}
      {previewSources.length > 0 && <div className={multiple ? "flex flex-wrap gap-2" : "max-w-64"}>
        {previewSources.map((source, index) => (
          <Image key={`${source}-${index}`} src={source} unoptimized={!canOptimizeImage(source)}
            alt={multiple ? `Image ${index + 1} preview` : "Current image preview"}
            width={480} height={270} sizes={multiple ? "80px" : "256px"}
            className={`rounded border border-zinc-700 bg-black object-contain ${multiple ? "h-16 w-20" : "aspect-video w-full"}`} />
        ))}
      </div>}
    </div>
  );
}
