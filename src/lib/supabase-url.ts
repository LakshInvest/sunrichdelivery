/** Public endpoint of the existing Sunrich backend; never contains credentials. */
export const BROWSER_SUPABASE_URL = "https://api.sunrich.in";
const PROJECT_REF = "nxlmiovntfdsunqydrqd";

/** Repair previously stored storage links without changing their path or signed token. */
export function browserStorageUrl(value: string, sourceOrigin?: string): string {
  try {
    const url = new URL(value);
    const legacyHost = `${PROJECT_REF}.${["supabase", "co"].join(".")}`;
    const internalOrigin = sourceOrigin ? new URL(sourceOrigin).origin : null;
    if (url.pathname.startsWith("/storage/v1/") &&
        (url.hostname === legacyHost || url.origin === internalOrigin)) {
      return BROWSER_SUPABASE_URL + url.pathname + url.search + url.hash;
    }
  } catch { /* Relative paths, data URLs and local previews stay unchanged. */ }
  return value;
}