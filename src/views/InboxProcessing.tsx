import { Btn, Card, Section } from "../lib/atoms";
import { I } from "../lib/icons";
import { PROVIDER_LOGOS } from "../lib/providers";
import { JobCard } from "../components/JobCard";
import { DropZone } from "../components/DropZone";
import { useApp } from "../state/store";
import type { JobSnapshot, JobSource } from "../state/types";

export function InboxProcessing({
  jobs,
  onCancel,
  onStartAnother,
  modelLabel,
  langLabel,
}: {
  jobs: JobSnapshot[];
  onCancel: (jobId: string) => void;
  onStartAnother: (source: JobSource) => void;
  modelLabel: string;
  langLabel: string;
}) {
  const prefs = useApp((s) => s.prefs);
  const running = jobs.filter((j) => j.state === "running");
  const queued = jobs.filter((j) => j.state === "queued");
  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: 18, padding: 4 }}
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
            Processing
          </div>
          <div style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 4 }}>
            {running.length} running · {queued.length} queued · limit{" "}
            {prefs.max_concurrent_jobs} concurrent.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn icon={<I.folder width={13} height={13} />}>
            Show working folder
          </Btn>
        </div>
      </div>

      <DropZone density={prefs.density} onSubmit={onStartAnother} />

      {running.length === 0 && queued.length === 0 && (
        <Card>
          <div
            style={{
              padding: 18,
              textAlign: "center",
              color: "var(--text-3)",
              fontSize: 12.5,
            }}
          >
            No jobs running.
          </div>
        </Card>
      )}

      {running.map((j) => (
        <JobCard
          key={j.id}
          job={j}
          onCancel={() => onCancel(j.id)}
          modelLabel={modelLabel}
          langLabel={langLabel}
        />
      ))}

      {queued.length > 0 && (
        <Section title={`Queued (${queued.length})`}>
          <Card padded={false}>
            {queued.map((q, i) => (
              <div
                key={q.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 12px",
                  borderBottom:
                    i < queued.length - 1 ? "0.5px solid var(--line)" : 0,
                }}
              >
                <div className="dot idle" />
                <span>
                  {PROVIDER_LOGOS[q.provider as keyof typeof PROVIDER_LOGOS] ??
                    PROVIDER_LOGOS.file}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{q.title}</div>
                  <div style={{ fontSize: 11, color: "var(--text-3)" }}>
                    waiting for a slot
                  </div>
                </div>
                <Btn
                  size="sm"
                  variant="ghost"
                  icon={<I.x width={12} height={12} />}
                  onClick={() => onCancel(q.id)}
                />
              </div>
            ))}
          </Card>
        </Section>
      )}
    </div>
  );
}
