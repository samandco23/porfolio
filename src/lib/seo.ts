import type { Metadata } from "next";
import { readPreferences } from "./server-preferences";
import { normalizeLocale } from "./preferences";
import { getProfile, getSiteContent } from "@/lib/queries";
import { getSiteUrl } from "@/lib/site-url";
import { SITE_NAME } from "@/lib/constants";
import { localizedPath } from "./locale-routes";

export async function pageMetadata({ title, description, path, kind = "site", slug, publishedAt, updatedAt, authorName }: {
  title: string; description: string; path: string;
  kind?: "site" | "project" | "article" | "moment"; slug?: string;
  publishedAt?: Date | string | null; updatedAt?: Date | string;
  authorName?: string | null;
}): Promise<Metadata> {
  const [profile, copy] = await Promise.all([getProfile(), getSiteContent()]);
  const { locale } = await readPreferences(normalizeLocale(copy["site.language"]));
  const origin = profile?.siteUrl ? new URL(profile.siteUrl) : getSiteUrl();
  const url = new URL(localizedPath(path, locale), origin).toString();
  const languages = {
    fr: new URL(localizedPath(path, "fr"), origin).toString(),
    en: new URL(localizedPath(path, "en"), origin).toString(),
    "x-default": new URL(localizedPath(path, "fr"), origin).toString(),
  };
  const image = new URL("/api/og", origin);
  image.searchParams.set("kind", kind);
  image.searchParams.set("lang", locale);
  if (slug) image.searchParams.set("slug", slug);
  const images = [{ url: image.toString(), width: 1200, height: 630, alt: title }];
  const common = { title, description, url, siteName: profile?.siteName || profile?.fullName || SITE_NAME, images };
  const author = authorName || profile?.fullName;
  return {
    title, description, alternates: { canonical: url, languages },
    openGraph: kind === "article" ? {
      ...common, type: "article",
      publishedTime: publishedAt ? new Date(publishedAt).toISOString() : undefined,
      modifiedTime: updatedAt ? new Date(updatedAt).toISOString() : undefined,
      authors: author ? [author] : undefined,
    } : { ...common, type: "website", locale: locale === "fr" ? "fr_FR" : "en_US" },
    twitter: { card: "summary_large_image", title, description, images: [image.toString()] },
  };
}

export function serializeJsonLd(value: Record<string, unknown>): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
