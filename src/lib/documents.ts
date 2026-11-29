export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;
export const DOCUMENT_PATH = "/api/files/";
export const DOCUMENT_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export function isDocumentPath(value: string): boolean {
  return value.startsWith(DOCUMENT_PATH) && DOCUMENT_ID.test(value.slice(DOCUMENT_PATH.length));
}
