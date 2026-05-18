import { Pill } from "../lib/atoms";
import { I } from "../lib/icons";
import { PROVIDER_LOGOS } from "../lib/providers";
import type { HistoryItem } from "../state/types";

function fmtDuration(s: number | null): string {
  if (!s) return "—";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  if (h > 0)
    return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function fmtWhen(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  const sameDay =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (sameDay) return `Today ${hm}`;
  if (isYesterday) return `Yesterday ${hm}`;
  const ago = Math.floor((Date.now() - ts) / 86400000);
  if (ago < 7) return `${ago}d ago`;
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function DoneRow({
  item,
  onSelect,
  selected,
}: {
  item: HistoryItem;
  onSelect?: () => void;
  selected?: boolean;
}) {
  return (
    <div
      onClick={onSelect}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 12px",
        borderRadius: 8,
        cursor: "default",
        background: selected ? "var(--accent-2)" : "transparent",
        border:
          "0.5px solid " +
          (selected ? "oklch(from var(--accent) l c h / 0.3)" : "transparent"),
      }}
    >
      <span>{PROVIDER_LOGOS[item.provider] ?? PROVIDER_LOGOS.file}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 500,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {item.title}
        </div>
        <div
          style={{
            fontSize: 11,
            color: "var(--text-3)",
            display: "flex",
            gap: 6,
            marginTop: 1,
          }}
        >
          <span>{fmtDuration(item.duration_sec)}</span>
          <span>·</span>
          <span className="mono">{item.model_id}</span>
          <span>·</span>
          <span>{fmtWhen(item.finished_at)}</span>
        </div>
      </div>
      <Pill tone="good">
        <I.check width={10} height={10} /> Done
      </Pill>
    </div>
  );
}
