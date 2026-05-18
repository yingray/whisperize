import { useEffect, useRef } from "react";

export interface TerminalLine {
  text: string;
  tone?: "prompt" | "good" | "warn" | "bad" | "dim";
  cursor?: boolean;
}

const TONE_COLORS = {
  prompt: "#8be9fd",
  good: "#8aff80",
  warn: "#ffd866",
  bad: "#ff7b7b",
  dim: "rgba(255,255,255,0.45)",
  default: "#d4d8e0",
} as const;

export function TerminalStream({
  lines,
  height = 200,
}: {
  lines: TerminalLine[];
  height?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [lines]);
  return (
    <div
      style={{
        background: "#0e1116",
        borderRadius: 10,
        border: "0.5px solid rgba(255,255,255,0.08)",
        overflow: "hidden",
        height,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          height: 28,
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 12px",
          borderBottom: "0.5px solid rgba(255,255,255,0.08)",
          background: "rgba(255,255,255,0.03)",
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: "#ff5f57",
          }}
        />
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: "#febc2e",
          }}
        />
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: "#28c840",
          }}
        />
        <span
          style={{
            flex: 1,
            textAlign: "center",
            fontSize: 11,
            color: "rgba(255,255,255,0.5)",
            fontFamily: "var(--font-mono)",
          }}
        >
          ~ — zsh
        </span>
      </div>
      <div
        ref={ref}
        style={{
          flex: 1,
          overflow: "auto",
          padding: "10px 14px",
          fontFamily: "var(--font-mono)",
          fontSize: 11.5,
          lineHeight: 1.55,
          color: "#d4d8e0",
        }}
      >
        {lines.map((l, i) => (
          <div
            key={i}
            style={{
              color: TONE_COLORS[l.tone ?? "default"] ?? TONE_COLORS.default,
              whiteSpace: "pre-wrap",
            }}
          >
            {l.tone === "prompt" && (
              <span style={{ color: "#bd93f9" }}>➜ </span>
            )}
            {l.text}
            {l.cursor && (
              <span
                className="caret"
                style={{
                  display: "inline-block",
                  width: 8,
                  height: 13,
                  marginLeft: 2,
                  background: "#d4d8e0",
                  verticalAlign: "text-bottom",
                  animation: "whisperize-caret 1s steps(2) infinite",
                }}
              />
            )}
          </div>
        ))}
      </div>
      <style>{`@keyframes whisperize-caret { 0%,50% { opacity: 1 } 50.01%,100% { opacity: 0 } }`}</style>
    </div>
  );
}
