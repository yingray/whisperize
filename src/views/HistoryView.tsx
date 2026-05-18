import { Card } from "../lib/atoms";
import { DoneRow } from "../components/DoneRow";
import { useApp } from "../state/store";

export function HistoryView() {
  const history = useApp((s) => s.history);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <div style={{ fontSize: 22, fontWeight: 700 }}>History</div>
        <div style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 4 }}>
          Every subtitle file you've produced. Re-export or delete from here.
        </div>
      </div>
      <Card padded={false} style={{ padding: 6 }}>
        {history.length === 0 && (
          <div
            style={{
              padding: 36,
              textAlign: "center",
              color: "var(--text-3)",
              fontSize: 13,
            }}
          >
            No transcriptions yet.
          </div>
        )}
        {history.map((it) => (
          <DoneRow key={it.id} item={it} />
        ))}
      </Card>
    </div>
  );
}
