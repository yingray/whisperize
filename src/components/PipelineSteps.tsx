import { Fragment } from "react";
import { I } from "../lib/icons";
import { PIPELINE_STEPS } from "../lib/fixtures";

const ICONS = {
  download: <I.download width={14} height={14} />,
  extract: <I.waveform width={14} height={14} />,
  transcribe: <I.cpu width={14} height={14} />,
  export: <I.type width={14} height={14} />,
} as const;

export const PIPELINE = PIPELINE_STEPS.map((s) => ({
  ...s,
  icon: ICONS[s.id],
}));

export function PipelineSteps({
  activeIdx,
  progress,
  completed,
}: {
  activeIdx: number;
  progress: number;
  completed?: boolean;
}) {
  return (
    <div style={{ display: "flex", alignItems: "stretch", gap: 0 }}>
      {PIPELINE.map((s, i) => {
        const isActive = i === activeIdx;
        const isDone = completed || i < activeIdx;
        const isPending = !completed && i > activeIdx;
        return (
          <Fragment key={s.id}>
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: 6,
                opacity: isPending ? 0.45 : 1,
                transition: "opacity 0.3s",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: isDone
                      ? "var(--good)"
                      : isActive
                        ? "var(--accent)"
                        : "var(--panel-2)",
                    color: isDone || isActive ? "#fff" : "var(--text-3)",
                    border:
                      !isDone && !isActive ? "0.5px solid var(--line-2)" : 0,
                    fontSize: 10,
                    fontWeight: 600,
                  }}
                >
                  {isDone ? <I.check width={11} height={11} /> : i + 1}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>{s.label}</div>
              </div>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 10.5,
                  color: "var(--text-3)",
                  paddingLeft: 26,
                }}
              >
                {s.mono}
              </div>
              <div
                style={{
                  height: 3,
                  borderRadius: 2,
                  background: "var(--panel-2)",
                  overflow: "hidden",
                  marginLeft: 26,
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: isDone ? "100%" : isActive ? `${progress}%` : "0%",
                    background: isDone ? "var(--good)" : "var(--accent)",
                    transition: "width 0.3s linear",
                  }}
                />
              </div>
            </div>
            {i < PIPELINE.length - 1 && (
              <div style={{ width: 8, flexShrink: 0 }} />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
