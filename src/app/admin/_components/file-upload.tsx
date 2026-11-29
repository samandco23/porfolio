"use client";

import { useId, useState } from "react";
import { Upload } from "lucide-react";
import { MAX_DOCUMENT_BYTES } from "@/lib/documents";

type UploadedFile = { url: string; name: string };

export function FileUpload({ resume = false, disabled = false, onUploadChange, onUploaded }: {
  resume?: boolean;
  disabled?: boolean;
  onUploadChange?: (pending: boolean) => void;
  onUploaded: (files: UploadedFile[]) => void;
}) {
  const id = useId();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [failures, setFailures] = useState<string[]>([]);

  async function upload(files: File[]) {
    if (disabled || pending || !files.length) return;
    setPending(true);
    onUploadChange?.(true);
    setFailures([]);
    const uploaded: UploadedFile[] = [];
    const failed: string[] = [];
    try {
      for (const [index, file] of files.entries()) {
        setMessage(`Import du fichier ${index + 1} sur ${files.length}…`);
        try {
          if (!file.size || file.size > MAX_DOCUMENT_BYTES) throw new Error("Choisis un fichier de 4 Mo maximum.");
          const data = new FormData();
          data.set("file", file);
          if (resume) data.set("purpose", "resume");
          const response = await fetch("/api/admin/files", { method: "POST", body: data });
          const result = await response.json().catch(() => null);
          if (!response.ok || typeof result?.url !== "string" || typeof result?.name !== "string") {
            throw new Error(result?.error || "Impossible d’importer le fichier.");
          }
          uploaded.push({ url: result.url, name: result.name });
        } catch (error) {
          failed.push(`${file.name} · ${error instanceof Error ? error.message : "Échec de l’import."}`);
        }
      }
      if (uploaded.length) onUploaded(uploaded);
      const success = uploaded.length === 1 ? "1 fichier importé." : `${uploaded.length} fichiers importés.`;
      const nextStep = resume && uploaded.length ? " Enregistre le profil pour mettre le CV en ligne." : "";
      setMessage(uploaded.length ? success + nextStep : "Échec de l’import.");
      setFailures(failed);
    } finally {
      setPending(false);
      onUploadChange?.(false);
    }
  }

  return <div className="my-2 space-y-2 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
    <label htmlFor={id} className="btn-ghost cursor-pointer text-xs">
      <Upload aria-hidden="true" className="h-4 w-4" /> {resume ? "Importer le CV (PDF)" : "Importer des fichiers"}
    </label>
    <input id={id} type="file" className="sr-only" disabled={disabled || pending} multiple={!resume}
      accept={resume ? ".pdf,application/pdf" : undefined} aria-describedby={`${id}-size`}
      onChange={(event) => {
        const files = Array.from(event.currentTarget.files ?? []);
        event.currentTarget.value = "";
        void upload(files);
      }} />
    <p id={`${id}-size`} className="text-xs text-zinc-400">4 Mo maximum par fichier</p>
    <p role="status" className="text-sm text-zinc-300">{message}</p>
    {failures.length > 0 && <ul className="space-y-1 break-words text-sm text-red-400">
      {failures.map((failure, index) => <li key={`${index}-${failure}`}>{failure}</li>)}
    </ul>}
  </div>;
}
