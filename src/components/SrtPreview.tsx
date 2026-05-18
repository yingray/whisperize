import { SAMPLE_SRT } from "../lib/fixtures";
import type { SubFormat } from "../state/types";

export function SrtPreview({
  format,
  text,
}: {
  format: SubFormat;
  text?: string | null;
}) {
  if (text) {
    return (
      <pre
        className="mono"
        style={{
          margin: 0,
          fontSize: 12,
          lineHeight: 1.6,
          whiteSpace: "pre-wrap",
          color: "var(--text)",
        }}
      >
        {text}
      </pre>
    );
  }
  if (format === "txt") {
    return (
      <div
        style={{
          fontFamily: "var(--font-ui)",
          fontSize: 14,
          lineHeight: 1.7,
          color: "var(--text)",
          padding: 6,
        }}
      >
        {SAMPLE_SRT.map((c) => (
          <p key={c.i} style={{ margin: "0 0 8px 0" }}>
            {c.text}
          </p>
        ))}
      </div>
    );
  }
  return (
    <div
      style={{ fontFamily: "var(--font-mono)", fontSize: 12, lineHeight: 1.6 }}
    >
      {SAMPLE_SRT.map((c) => (
        <div key={c.i} style={{ marginBottom: 12 }}>
          <div style={{ color: "var(--text-3)" }}>{c.i}</div>
          <div style={{ color: "var(--accent)" }}>
            {c.t} --&gt; {c.t2}
          </div>
          <div
            style={{
              color: "var(--text)",
              fontFamily: "var(--font-ui)",
              fontSize: 13.5,
            }}
          >
            {c.text}
          </div>
        </div>
      ))}
    </div>
  );
}
