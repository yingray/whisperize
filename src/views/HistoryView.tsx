import { Card } from "../lib/atoms";
import { DoneRow } from "../components/DoneRow";
import { useApp } from "../state/store";

export function HistoryView({ onOpen }: { onOpen: (jobId: string) => void }) {
  const history = useApp((s) => s.history);
  const selectedJobId = useApp((s) => s.selectedJobId);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <div style={{ fontSize: 22, fontWeight: 700 }}>History</div>
        <div style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 4 }}>
          Click an entry to view its subtitles. Re-export or delete from there.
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
          <DoneRow
            key={it.id}
            item={it}
            selected={selectedJobId === it.job_id}
            onSelect={() => onOpen(it.job_id)}
          />
        ))}
      </Card>
    </div>
  );
}
