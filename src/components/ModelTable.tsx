import { Btn, Card, Pill } from "../lib/atoms";
import { I } from "../lib/icons";
import type { ModelInfo } from "../state/types";

function fmtSize(bytes: number): string {
  if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + " GB";
  return Math.round(bytes / 1e6) + " MB";
}

export function ModelTable({
  models,
  selected,
  onSelect,
  onDownload,
}: {
  models: ModelInfo[];
  selected: string | null;
  onSelect: (id: string) => void;
  onDownload?: (id: string) => void;
}) {
  const columns = "24px 1.2fr 0.7fr 0.7fr 1fr 1.6fr 0.9fr";
  return (
    <Card padded={false}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: columns,
          gap: 0,
          fontSize: 11,
          fontWeight: 600,
          color: "var(--text-3)",
          padding: "10px 14px",
          borderBottom: "0.5px solid var(--line)",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
        }}
      >
        <div />
        <div>Model</div>
        <div>Size</div>
        <div>Speed</div>
        <div>Accuracy</div>
        <div>Notes</div>
        <div style={{ textAlign: "right" }}>Status</div>
      </div>
      {models.map((m) => {
        const isSel = selected === m.id;
        return (
          <div
            key={m.id}
            onClick={() => onSelect(m.id)}
            style={{
              display: "grid",
              gridTemplateColumns: columns,
              gap: 0,
              alignItems: "center",
              padding: "12px 14px",
              borderBottom: "0.5px solid var(--line)",
              background: isSel ? "var(--accent-2)" : "transparent",
              cursor: "default",
            }}
          >
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: "50%",
                border:
                  "1px solid " + (isSel ? "var(--accent)" : "var(--line-2)"),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {isSel && (
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "var(--accent)",
                  }}
                />
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <div className="mono" style={{ fontSize: 13, fontWeight: 600 }}>
                {m.filename}
              </div>
              <div style={{ fontSize: 10.5, color: "var(--text-3)" }}>
                {m.languages} · RAM {m.ram_label}
                {m.is_default ? " · Default" : ""}
              </div>
            </div>
            <div
              style={{ fontSize: 12.5, color: "var(--text-2)" }}
              className="mono"
            >
              {fmtSize(m.size_bytes)}
            </div>
            <div
              style={{ fontSize: 12.5, color: "var(--text-2)" }}
              className="mono"
            >
              {m.speed_label}
            </div>
            <div style={{ display: "flex", gap: 2 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  style={{
                    width: 18,
                    height: 5,
                    borderRadius: 2,
                    background:
                      n <= m.accuracy ? "var(--accent)" : "var(--panel-2)",
                  }}
                />
              ))}
            </div>
            <div
              style={{ fontSize: 12, color: "var(--text-2)", lineHeight: 1.4 }}
            >
              {m.notes}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              {m.installed ? (
                <Pill tone="good">
                  <I.check width={10} height={10} /> Installed
                </Pill>
              ) : (
                <Btn
                  size="sm"
                  icon={<I.arrowDown width={11} height={11} />}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDownload?.(m.id);
                  }}
                >
                  Download
                </Btn>
              )}
            </div>
          </div>
        );
      })}
    </Card>
  );
}
