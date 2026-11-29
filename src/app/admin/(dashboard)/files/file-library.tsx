"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileUpload } from "@/app/admin/_components/file-upload";

export function LibraryUpload({ firstPage, base }: { firstPage: boolean; base: string }) {
  const router = useRouter();
  return <FileUpload onUploaded={() => {
    if (firstPage) router.refresh();
    else router.replace(base);
  }} />;
}

export function FileLinks({ name, path }: { name: string; path: string }) {
  const [status, setStatus] = useState("");
  const label = name.replaceAll("\\", "\\\\").replaceAll("[", "\\[").replaceAll("]", "\\]");
  const markdown = `[${label}](${path})`;
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Copié.");
    } catch {
      setStatus(value);
    }
  }
  return <div className="flex flex-wrap items-center gap-2">
    <a className="btn-ghost" href={path} download>Télécharger</a>
    <button type="button" className="btn-ghost" onClick={() => void copy(new URL(path, window.location.origin).href)}>Copier le lien</button>
    <button type="button" className="btn-ghost" onClick={() => void copy(markdown)}>Copier en Markdown</button>
    {status && <p role="status" className="break-all text-xs text-zinc-300">{status}</p>}
  </div>;
}
