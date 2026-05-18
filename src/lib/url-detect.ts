import type { Provider } from "../state/types";

export interface ParsedInput {
  kind: "url" | "unknown";
  provider: Provider;
  value: string;
}

export function detectProvider(input: string): ParsedInput | null {
  const s = input.trim();
  if (!s) return null;
  if (/youtube\.com|youtu\.be/i.test(s))
    return { kind: "url", provider: "youtube", value: s };
  if (/meet\.google\.com/i.test(s))
    return { kind: "url", provider: "meet", value: s };
  if (/facebook\.com|fb\.watch/i.test(s))
    return { kind: "url", provider: "facebook", value: s };
  if (/^https?:\/\//i.test(s))
    return { kind: "url", provider: "other", value: s };
  return null;
}
