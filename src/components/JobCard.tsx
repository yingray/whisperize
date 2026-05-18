import { Btn, Card, Pill } from "../lib/atoms";
import { I } from "../lib/icons";
import { PROVIDER_LOGOS } from "../lib/providers";
import type { JobSnapshot } from "../state/types";
import { PIPELINE, PipelineSteps } from "./PipelineSteps";

function formatEta(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")} left`;
}

export function JobCard({
  job,
  onCancel,
  modelLabel,
  langLabel,
}: {
  job: JobSnapshot;
  onCancel: () => void;
  modelLabel: string;
  langLabel: string;
}) {
  const overallPct = Math.round(
    ((job.active_step + job.progress / 100) / PIPELINE.length) * 100,
  );
  return (
    <Card style={{ padding: 16 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 14,
        }}
      >
        <span style={{ flexShrink: 0 }}>
          {PROVIDER_LOGOS[job.provider] ?? PROVIDER_LOGOS.file}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {job.title}
          </div>
          <div
            style={{
              fontSize: 11.5,
              color: "var(--text-3)",
              display: "flex",
              gap: 6,
              alignItems: "center",
              marginTop: 2,
            }}
          >
            {job.duration_sec != null && (
              <>
                <span>
                  {Math.floor(job.duration_sec / 60)}:
                  {String(Math.floor(job.duration_sec % 60)).padStart(2, "0")}
                </span>
                <span>·</span>
              </>
            )}
            <span className="mono">model {modelLabel}</span>
            <span>·</span>
            <span>{langLabel}</span>
          </div>
        </div>
        <Pill tone="accent">{overallPct}%</Pill>
        <Btn
          icon={<I.x width={13} height={13} />}
          size="sm"
          variant="ghost"
          onClick={onCancel}
        />
      </div>
      <PipelineSteps activeIdx={job.active_step} progress={job.progress} />
      <div
        style={{
          marginTop: 14,
          padding: "8px 12px",
          borderRadius: 8,
          background: "oklch(from var(--text) l c h / 0.04)",
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--text-2)",
          display: "flex",
          alignItems: "center",
          gap: 8,
          overflow: "hidden",
        }}
      >
        <I.terminal width={13} height={13} />
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            flex: 1,
          }}
        >
          {job.last_log_line}
        </span>
        <span style={{ color: "var(--text-3)" }}>{formatEta(job.eta_sec)}</span>
      </div>
    </Card>
  );
}
