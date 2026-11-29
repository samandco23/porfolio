import { z } from "zod";
import { isUploadedImagePath } from "./media";

export const webUrl = z.string().trim().max(500).url("Must be a valid URL").refine(
  (value) => /^https?:\/\//i.test(value),
  "Use an HTTP or HTTPS URL",
);

export const imageSource = webUrl.or(z.string().trim().refine(isUploadedImagePath, "Use an uploaded image or an HTTP(S) URL"));

export const MAX_PROJECT_SCREENSHOTS = 6;

export function readScreenshotLines(value: string): string[] {
  return value.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
}

export const caseStudySchema = z.object({
  challenge: z.string().trim().max(2000).default(""),
  approach: z.string().trim().max(2000).default(""),
  outcome: z.string().trim().max(2000).default(""),
  screenshots: z.string().trim().max(4000).default("").refine((value) => {
    const urls = readScreenshotLines(value);
    return urls.length <= MAX_PROJECT_SCREENSHOTS && urls.every((url) => imageSource.safeParse(url).success);
  }, `Add up to ${MAX_PROJECT_SCREENSHOTS} images, one per line`),
});

export type CaseStudy = z.infer<typeof caseStudySchema>;
const PREFIX = "<!-- portfolio-case-study:v1:";

export function serializeProjectContent(content: string, details: CaseStudy): string {
  if (Object.values(details).every((value) => !value)) return content;
  return `${PREFIX}${encodeURIComponent(JSON.stringify(details))} -->\n${content}`;
}

/** Legacy markdown remains usable without any database migration. */
export function parseProjectContent(stored: string): { content: string; details: CaseStudy } {
  const empty = caseStudySchema.parse({});
  if (!stored.startsWith(PREFIX)) return { content: stored, details: empty };
  const end = stored.indexOf(" -->\n");
  if (end < 0) return { content: stored, details: empty };
  try {
    const details = caseStudySchema.parse(JSON.parse(decodeURIComponent(stored.slice(PREFIX.length, end))));
    return { details, content: stored.slice(end + 5) };
  } catch {
    return { content: stored, details: empty };
  }
}
