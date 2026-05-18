import { Btn, Card, Section } from "../lib/atoms";
import { I } from "../lib/icons";
import { PROVIDER_LOGOS } from "../lib/providers";
import { JobCard } from "../components/JobCard";
import type { JobSnapshot } from "../state/types";

export function InboxProcessing({
  job,
  onCancel,
  queue,
  modelLabel,
  langLabel,
}: {
  job: JobSnapshot;
  onCancel: () => void;
  queue: {
    provider: "meet" | "file" | "youtube" | "facebook" | "other";
    title: string;
    sub: string;
  }[];
  modelLabel: string;
  langLabel: string;
}) {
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
            When it's done, subtitles are saved and you'll get a notification.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn icon={<I.pause width={12} height={12} />}>Pause</Btn>
          <Btn icon={<I.folder width={13} height={13} />}>
            Show working folder
          </Btn>
        </div>
      </div>

      <JobCard
        job={job}
        onCancel={onCancel}
        modelLabel={modelLabel}
        langLabel={langLabel}
      />

      <Section title="Up next">
        <Card padded={false}>
          {queue.length === 0 && (
            <div
              style={{
                padding: 18,
                textAlign: "center",
                color: "var(--text-3)",
                fontSize: 12,
              }}
            >
              No jobs queued.
            </div>
          )}
          {queue.map((q, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 12px",
                borderBottom:
                  i < queue.length - 1 ? "0.5px solid var(--line)" : 0,
              }}
            >
              <div className="dot idle" />
              <span>{PROVIDER_LOGOS[q.provider]}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{q.title}</div>
                <div style={{ fontSize: 11, color: "var(--text-3)" }}>
                  {q.sub}
                </div>
              </div>
              <Btn
                size="sm"
                variant="ghost"
                icon={<I.arrowUp width={12} height={12} />}
                title="Move up"
              />
              <Btn
                size="sm"
                variant="ghost"
                icon={<I.x width={12} height={12} />}
              />
            </div>
          ))}
        </Card>
      </Section>
    </div>
  );
}
