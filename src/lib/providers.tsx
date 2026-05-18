import type { JSX } from "react";
import { I } from "./icons";
import type { Provider } from "../state/types";

export const PROVIDER_LOGOS: Record<Provider, JSX.Element> = {
  youtube: (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <rect x="2" y="5" width="20" height="14" rx="3.5" fill="#FF0033" />
      <polygon points="10,9 16,12 10,15" fill="#fff" />
    </svg>
  ),
  meet: (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <rect x="2" y="6" width="14" height="12" rx="2" fill="#00897B" />
      <polygon points="16,10 22,7 22,17 16,14" fill="#FBBC04" />
    </svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <rect width="24" height="24" rx="5" fill="#1877F2" />
      <path
        d="M14 12h2.2l.3-2.8H14V7.7c0-.8.2-1.3 1.4-1.3H16.6V3.9c-.3 0-1-.1-1.9-.1-1.9 0-3.1 1.1-3.1 3.2v2.2H9.4V12h2.2v6H14v-6z"
        fill="#fff"
      />
    </svg>
  ),
  file: (
    <span
      style={{
        display: "inline-flex",
        width: 14,
        height: 14,
        alignItems: "center",
        justifyContent: "center",
        color: "var(--text-2)",
      }}
    >
      <I.file width={13} height={13} />
    </span>
  ),
  other: (
    <span
      style={{
        display: "inline-flex",
        width: 14,
        height: 14,
        alignItems: "center",
        justifyContent: "center",
        color: "var(--text-3)",
      }}
    >
      <I.link width={13} height={13} />
    </span>
  ),
};

export const PROVIDER_LABEL: Record<Provider, string> = {
  youtube: "YouTube",
  meet: "Google Meet",
  facebook: "Facebook",
  file: "File",
  other: "Link",
};
