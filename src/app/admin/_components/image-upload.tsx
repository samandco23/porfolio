"use client";

import { useId, useState } from "react";
import { Upload } from "lucide-react";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/media";

export function useImageUploads() {
  const [uploadCount, setUploadCount] = useState(0);
  return {
    uploading: uploadCount > 0,
    onUploadChange: (active: boolean) => setUploadCount((count) => count + (active ? 1 : -1)),
  };
}

export function ImageUpload({ disabled, onUploadChange, onUploaded, label = "Choose image file" }: {
  disabled: boolean;
  onUploadChange: (active: boolean) => void;
  onUploaded: (url: string) => void;
  label?: string;
}) {
  const id = useId();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(file?: File) {
    if (!file || pending || disabled) return;
    if (!file.size || file.size > MAX_IMAGE_BYTES) { setMessage("Choose an image up to 4 MB."); return; }
    setPending(true);
    onUploadChange(true);
    setMessage("");
    try {
      const data = new FormData();
      data.set("file", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body: data });
      const result = await response.json().catch(() => null);
      if (!response.ok || typeof result?.url !== "string") {
        throw new Error(result?.error || "Upload failed. Please try again.");
      }
      onUploaded(result.url);
      setMessage("Image uploaded. Save your changes to attach it.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed. Please try again.");
    } finally {
      setPending(false);
      onUploadChange(false);
    }
  }

  return (
    <div className="my-2 space-y-2 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
      <label htmlFor={id} className="btn-ghost cursor-pointer text-xs">
        <Upload aria-hidden="true" className="h-3.5 w-3.5" /> {pending ? "Uploading…" : label}
      </label>
      <input id={id} type="file" accept={ALLOWED_IMAGE_TYPES.join(",")} disabled={pending || disabled}
        className="sr-only" aria-describedby={`${id}-formats`} onChange={(event) => {
          void upload(event.target.files?.[0]);
          event.target.value = "";
        }} />
      <p id={`${id}-formats`} className="font-mono text-[11px] text-zinc-500">JPEG, PNG, WebP or AVIF · up to 4 MB</p>
      <p role="status" aria-live="polite" className="font-mono text-xs text-zinc-300">{message}</p>
    </div>
  );
}
