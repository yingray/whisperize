import { Btn, Card, Pill } from "../lib/atoms";
import { I } from "../lib/icons";
import { PROVIDER_LOGOS } from "../lib/providers";
import { SrtPreview } from "../components/SrtPreview";
import type { HistoryItem, SubFormat } from "../state/types";

function fmtDuration(s: number | null): string {
  if (!s) return "—";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        padding: "6px 8px",
        borderRadius: 6,
        background: "var(--window)",
        border: "0.5px solid var(--line)",
      }}
    >
      <div style={{ fontSize: 10, color: "var(--text-3)" }}>{label}</div>
      <div
        style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}
        className="mono"
      >
        {value}
      </div>
    </div>
  );
}

export function InboxDone({
  item,
  format,
  onFormat,
  previewText,
  onShowFiles,
  onCopy,
}: {
  item: HistoryItem;
  format: SubFormat;
  onFormat: (f: SubFormat) => void;
  previewText: string | null;
  onShowFiles?: () => void;
  onCopy?: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        padding: 4,
        height: "100%",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ flexShrink: 0 }}>
          {PROVIDER_LOGOS[item.provider] ?? PROVIDER_LOGOS.file}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.01em" }}
          >
            {item.title}
          </div>
          <div
            style={{
              fontSize: 12,
              color: "var(--text-2)",
              marginTop: 2,
              display: "flex",
              gap: 6,
            }}
          >
            <span>{fmtDuration(item.duration_sec)}</span>
            <span>·</span>
            <span className="mono">{item.model_id}</span>
            <span>·</span>
            <span>{item.language ?? "auto"}</span>
            <span>·</span>
            <span>
              Finished {new Date(item.finished_at).toLocaleTimeString()}
            </span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn icon={<I.folder width={13} height={13} />} onClick={onShowFiles}>
            Show files
          </Btn>
          <Btn icon={<I.download width={13} height={13} />} variant="primary">
            Download subtitles
          </Btn>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div className="seg">
          {(["srt", "txt", "vtt"] as const).map((f) => (
            <button
              key={f}
              aria-pressed={format === f}
              onClick={() => onFormat(f)}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <Btn
          size="sm"
          icon={<I.copy width={11} height={11} />}
          onClick={onCopy}
        >
          Copy
        </Btn>
        <Btn size="sm" icon={<I.search width={11} height={11} />}>
          Search
        </Btn>
        <Pill tone="good">
          <I.check width={10} height={10} /> Saved to {item.output_dir}
        </Pill>
      </div>

      <Card
        padded={false}
        style={{ flex: 1, overflow: "hidden", display: "flex", minHeight: 0 }}
      >
        <div style={{ flex: 1, overflow: "auto", padding: "18px 22px" }}>
          <SrtPreview format={format} text={previewText} />
        </div>
        <div
          style={{
            width: 220,
            flexShrink: 0,
            borderLeft: "0.5px solid var(--line)",
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: 14,
            background: "var(--panel)",
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: "var(--text-3)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            Files
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {item.output_files.map((f) => {
              const name = f.split("/").pop() ?? f;
              const ext = (name.split(".").pop() ?? "").toUpperCase();
              return (
                <div
                  key={f}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "6px 8px",
                    borderRadius: 6,
                    background: "var(--window)",
                    border: "0.5px solid var(--line)",
                  }}
                >
                  <I.file
                    width={13}
                    height={13}
                    style={{ color: "var(--text-3)" }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      className="mono"
                      style={{
                        fontSize: 11,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {name}
                    </div>
                    <div style={{ fontSize: 10, color: "var(--text-3)" }}>
                      {ext}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: "var(--text-3)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            Stats
          </div>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}
          >
            <Stat
              label="Words"
              value={item.word_count?.toLocaleString() ?? "—"}
            />
            <Stat
              label="Segments"
              value={item.segment_count?.toLocaleString() ?? "—"}
            />
            <Stat
              label="Run time"
              value={
                item.run_time_sec
                  ? `${Math.floor(item.run_time_sec / 60)}:${String(Math.floor(item.run_time_sec % 60)).padStart(2, "0")}`
                  : "—"
              }
            />
            <Stat
              label="Avg conf."
              value={item.avg_confidence?.toFixed(2) ?? "—"}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
