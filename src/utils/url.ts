/**
 * Sanitize external/relative URLs to prevent XSS and open redirects
 * via javascript:, data:, vbscript:, control chars, // or /\ bypasses.
 */
export function sanitizeExternalUrl(url?: string | null): string | undefined {
  if (!url || typeof url !== "string") return undefined;
  const cleaned = url.replace(/[\x00-\x1F\x7F]+/g, "").trim();
  if (!cleaned) return undefined;

  if (cleaned.startsWith("/")) {
    if (cleaned.startsWith("//") || cleaned.startsWith("/\\")) {
      return undefined;
    }
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }

  return undefined;
}

/**
 * Validate WhatsApp direct link strictly against official wa.me / api.whatsapp.com origins.
 */
export function sanitizeWhatsAppUrl(url?: string | null): string | undefined {
  const safe = sanitizeExternalUrl(url);
  if (!safe) return undefined;
  try {
    const parsed = new URL(safe);
    if (
      parsed.protocol === "https:" &&
      (parsed.hostname === "wa.me" || parsed.hostname === "api.whatsapp.com")
    ) {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * Validate plain email string before interpolating into mailto: links.
 */
export function sanitizeEmailAddress(email?: string | null): string | undefined {
  if (!email || typeof email !== "string") return undefined;
  const trimmed = email.trim();
  if (/^[^\s@?#"'<>]+@[^\s@?#"'<>]+\.[^\s@?#"'<>]+$/.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}
