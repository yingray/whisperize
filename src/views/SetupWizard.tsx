import { useEffect, useMemo, useState } from "react";
import { Btn } from "../lib/atoms";
import { I } from "../lib/icons";
import { DEPS, DepRow, type DepUiState } from "../components/DepRow";
import { ModelTable } from "../components/ModelTable";
import {
  TerminalStream,
  type TerminalLine,
} from "../components/TerminalStream";
import { useApp } from "../state/store";
import type { DepStatus } from "../state/types";

function ui(status: DepStatus | undefined): DepUiState {
  if (!status || !status.installed) return { kind: "missing" };
  if (status.latest && status.version && status.latest !== status.version) {
    return { kind: "update", version: status.version, latest: status.latest };
  }
  return { kind: "installed", version: status.version ?? "" };
}

export function SetupWizard({
  onFinish,
  onInstallAll,
  installing,
  terminalLines,
  installingState,
}: {
  onFinish: () => void;
  onInstallAll: () => void;
  installing: boolean;
  terminalLines: TerminalLine[];
  installingState: Record<string, DepUiState | undefined>;
}) {
  const [step, setStep] = useState(0);
  const deps = useApp((s) => s.deps);
  const models = useApp((s) => s.models);
  const allDone = useMemo(
    () =>
      DEPS.every((d) => {
        const s = ui(deps.find((dd) => dd.id === d.id));
        return s.kind === "installed" || s.kind === "update";
      }),
    [deps],
  );

  useEffect(() => {
    if (installing) setStep(1);
  }, [installing]);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "oklch(from var(--bg) l c h / 0.7)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 5,
        padding: 28,
      }}
    >
      <div
        style={{
          width: "min(880px, 100%)",
          maxHeight: "100%",
          background: "var(--window)",
          borderRadius: 14,
          border: "0.5px solid var(--line)",
          boxShadow:
            "0 30px 80px rgba(0,0,0,0.25), 0 0 0 0.5px rgba(0,0,0,0.1)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "20px 24px 18px",
            borderBottom: "0.5px solid var(--line)",
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background:
                "linear-gradient(135deg, var(--accent), oklch(from var(--accent) calc(l - 0.1) c calc(h + 30)))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              boxShadow: "0 4px 16px oklch(from var(--accent) l c h / 0.4)",
            }}
          >
            <I.waveform width={22} height={22} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>
              Welcome to Whisperize
            </div>
            <div
              style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 2 }}
            >
              We need three local command-line tools to get started. We'll
              install them all with Homebrew.
            </div>
          </div>
          <div style={{ display: "flex", gap: 5 }}>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{
                  width: 18,
                  height: 4,
                  borderRadius: 2,
                  background: i <= step ? "var(--accent)" : "var(--panel-2)",
                }}
              />
            ))}
          </div>
        </div>

        <div
          style={{
            padding: "20px 24px",
            overflow: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          {step === 0 && (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: 12,
                }}
              >
                {DEPS.map((d) => (
                  <div
                    key={d.id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: "var(--panel)",
                      border: "0.5px solid var(--line)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    <I.package
                      width={18}
                      height={18}
                      style={{ color: "var(--text-2)" }}
                    />
                    <div style={{ fontSize: 13, fontWeight: 600 }}>
                      {d.name}
                    </div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: "var(--text-3)",
                        lineHeight: 1.5,
                      }}
                    >
                      {d.desc}
                    </div>
                    <code
                      style={{
                        fontSize: 11,
                        color: "var(--text-2)",
                        marginTop: "auto",
                        paddingTop: 8,
                      }}
                    >
                      {d.cmd}
                    </code>
                  </div>
                ))}
              </div>
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                  padding: 12,
                  borderRadius: 10,
                  background: "oklch(from var(--accent) 0.97 0.04 h)",
                  border: "0.5px solid oklch(from var(--accent) l c h / 0.2)",
                  color: "var(--text)",
                  fontSize: 12,
                }}
              >
                <span style={{ color: "var(--accent)", marginTop: 1 }}>
                  <I.alert width={14} height={14} />
                </span>
                <span>
                  Whisperize never uploads your audio. Everything runs locally
                  with whisper.cpp on your Mac, using Apple Silicon Metal
                  acceleration.
                </span>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                Check required packages
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {DEPS.map((d) => (
                  <DepRow
                    key={d.id}
                    dep={d}
                    state={
                      installingState[d.id] ??
                      ui(deps.find((dd) => dd.id === d.id))
                    }
                    onInstall={onInstallAll}
                  />
                ))}
              </div>
              <TerminalStream lines={terminalLines} height={180} />
            </>
          )}

          {step === 2 && (
            <>
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                Pick a default model
              </div>
              <div
                style={{ fontSize: 12, color: "var(--text-2)", marginTop: -8 }}
              >
                Easy to change later — for first runs we recommend the Breeze
                ASR model for Chinese, or <code>small</code> (466 MB) for
                English.
              </div>
              <ModelTable
                models={models}
                selected={"breeze-asr-q5k"}
                onSelect={() => {}}
              />
            </>
          )}
        </div>

        <div
          style={{
            padding: "14px 24px",
            borderTop: "0.5px solid var(--line)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: "var(--panel)",
          }}
        >
          <button
            type="button"
            onClick={onFinish}
            style={{
              background: "transparent",
              border: 0,
              color: "var(--text-3)",
              font: "inherit",
              fontSize: 12,
              cursor: "default",
            }}
          >
            Skip for now
          </button>
          <div style={{ flex: 1 }} />
          {step > 0 && <Btn onClick={() => setStep(step - 1)}>Back</Btn>}
          {step === 0 && (
            <Btn variant="primary" onClick={() => setStep(1)}>
              Start checking
            </Btn>
          )}
          {step === 1 && (
            <>
              {!installing && !allDone && (
                <Btn variant="primary" onClick={onInstallAll}>
                  Install all
                </Btn>
              )}
              {allDone && (
                <Btn variant="primary" onClick={() => setStep(2)}>
                  Continue
                </Btn>
              )}
            </>
          )}
          {step === 2 && (
            <Btn variant="primary" onClick={onFinish}>
              Finish setup
            </Btn>
          )}
        </div>
      </div>
    </div>
  );
}
