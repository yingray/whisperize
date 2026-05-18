import { Btn, Card, Section } from "../lib/atoms";
import { I } from "../lib/icons";
import { DoneRow } from "../components/DoneRow";
import { DropZone } from "../components/DropZone";
import { useApp } from "../state/store";
import type { JobSource } from "../state/types";

function SmallStat({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <Card>
      <div
        style={{
          fontSize: 10.5,
          fontWeight: 600,
          color: "var(--text-3)",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
        }}
      >
        {label}
      </div>
      <div
        style={{ fontSize: 14, fontWeight: 600, marginTop: 6 }}
        className="mono"
      >
        {value}
      </div>
      <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 3 }}>
        {sub}
      </div>
    </Card>
  );
}

export function InboxReady({
  onStart,
}: {
  onStart: (source: JobSource) => void;
}) {
  const prefs = useApp((s) => s.prefs);
  const history = useApp((s) => s.history);
  const recent = history.slice(0, 4);
  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: 20, padding: 4 }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div
            style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.01em" }}
          >
            Inbox
          </div>
          <div style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 4 }}>
            Drop an audio or video file, or paste a link — Whisperize takes it
            from there.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn icon={<I.folder width={13} height={13} />}>
            Batch from folder
          </Btn>
          <Btn icon={<I.list width={13} height={13} />}>History</Btn>
        </div>
      </div>

      <DropZone density={prefs.density} onSubmit={onStart} />

      <Section title="Recently completed">
        <Card padded={false} style={{ padding: 6 }}>
          {recent.length === 0 && (
            <div
              style={{
                padding: 24,
                textAlign: "center",
                color: "var(--text-3)",
                fontSize: 12.5,
              }}
            >
              No completed jobs yet — your finished transcriptions will show up
              here.
            </div>
          )}
          {recent.map((it) => (
            <DoneRow key={it.id} item={it} />
          ))}
        </Card>
      </Section>

      <Section
        title="Defaults"
        action={
          <Btn size="sm" variant="ghost">
            Edit in preferences
          </Btn>
        }
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 10,
          }}
        >
          <SmallStat
            label="Model"
            value={prefs.active_model_id}
            sub="Metal · multilingual"
          />
          <SmallStat
            label="Output"
            value={prefs.default_format.toUpperCase()}
            sub={`Saved to ${prefs.save_location}`}
          />
          <SmallStat
            label="Language"
            value={
              prefs.language_hints.length
                ? prefs.language_hints.join(" / ")
                : "Auto-detect"
            }
            sub="Set in Preferences ▸ Advanced"
          />
        </div>
      </Section>
    </div>
  );
}
