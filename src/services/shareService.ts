export interface ClipboardWriter {
  writeText(text: string): Promise<void>;
}

export interface ShareTarget {
  share?: (data: ShareData) => Promise<void>;
  clipboard?: ClipboardWriter;
}

export type ShareOutcome = "shared" | "copied" | "cancelled" | "copy-unavailable";

function isLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".test") ||
    /^127(?:\.\d{1,3}){3}$/.test(host) ||
    /^10(?:\.\d{1,3}){3}$/.test(host) ||
    /^192\.168(?:\.\d{1,3}){2}$/.test(host) ||
    /^172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}$/.test(host)
  );
}

export function isLocalAppUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && isLocalHost(url.hostname);
  } catch {
    return false;
  }
}

function cleanAppUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

export function resolveShareUrl(
  currentUrl: string,
  productionUrl: string | null,
): string | null {
  const publicUrl = productionUrl ? cleanAppUrl(productionUrl) : null;
  if (isLocalAppUrl(currentUrl)) {
    return publicUrl;
  }
  return cleanAppUrl(currentUrl) ?? publicUrl;
}

function isAbortError(cause: unknown): boolean {
  return typeof DOMException !== "undefined" && cause instanceof DOMException
    ? cause.name === "AbortError"
    : typeof cause === "object" &&
        cause !== null &&
        "name" in cause &&
        cause.name === "AbortError";
}

export async function copyText(
  clipboard: ClipboardWriter | undefined,
  text: string,
): Promise<boolean> {
  try {
    if (!clipboard) return false;
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export async function shareOrCopy(target: ShareTarget, data: ShareData): Promise<ShareOutcome> {
  try {
    if (typeof target.share === "function") {
      try {
        await target.share(data);
        return "shared";
      } catch (cause) {
        if (isAbortError(cause)) return "cancelled";
      }
    }
  } catch {
    // Access to browser-provided APIs can itself fail in restricted contexts.
  }

  if (!data.url) return "copy-unavailable";
  let clipboard: ClipboardWriter | undefined;
  try {
    clipboard = target.clipboard;
  } catch {
    return "copy-unavailable";
  }
  const copied = await copyText(clipboard, data.url);
  return copied ? "copied" : "copy-unavailable";
}
