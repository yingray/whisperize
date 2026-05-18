import type { CSSProperties, ReactNode, MouseEvent } from "react";
import clsx from "clsx";

type Variant = "primary" | "ghost";
type Size = "sm" | "lg";

export function Btn({
  icon,
  children,
  variant,
  size,
  onClick,
  style,
  title,
  disabled,
  type = "button",
}: {
  icon?: ReactNode;
  children?: ReactNode;
  variant?: Variant;
  size?: Size;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  style?: CSSProperties;
  title?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const cls = clsx("btn", variant, size);
  return (
    <button
      type={type}
      className={cls}
      onClick={disabled ? undefined : onClick}
      style={{ opacity: disabled ? 0.5 : 1, ...style }}
      title={title}
      disabled={disabled}
    >
      {icon && <span style={{ display: "inline-flex" }}>{icon}</span>}
      {children && <span>{children}</span>}
    </button>
  );
}

export function Card({
  children,
  style,
  padded = true,
}: {
  children: ReactNode;
  style?: CSSProperties;
  padded?: boolean;
}) {
  return (
    <div
      style={{
        background: "var(--window)",
        border: "0.5px solid var(--line)",
        borderRadius: "var(--r-lg)",
        boxShadow: "var(--shadow-card)",
        padding: padded ? "var(--pad)" : 0,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

type PillTone = "neutral" | "good" | "warn" | "bad" | "accent";

const TONES: Record<PillTone, { bg: string; fg: string }> = {
  neutral: { bg: "var(--panel-2)", fg: "var(--text-2)" },
  good: { bg: "oklch(0.95 0.06 145)", fg: "oklch(0.4 0.12 145)" },
  warn: { bg: "oklch(0.95 0.07 75)", fg: "oklch(0.42 0.14 75)" },
  bad: { bg: "oklch(0.95 0.05 25)", fg: "oklch(0.45 0.16 25)" },
  accent: { bg: "var(--accent-2)", fg: "var(--accent)" },
};

export function Pill({
  children,
  tone = "neutral",
  style,
}: {
  children: ReactNode;
  tone?: PillTone;
  style?: CSSProperties;
}) {
  const t = TONES[tone];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        fontSize: 11,
        fontWeight: 500,
        padding: "2px 7px",
        borderRadius: 10,
        background: t.bg,
        color: t.fg,
        lineHeight: 1.5,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

export function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            fontSize: 11.5,
            fontWeight: 600,
            color: "var(--text-2)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          {title}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
