import { Btn, Pill } from "../lib/atoms";
import { I } from "../lib/icons";

export interface DepDescriptor {
  id: string;
  name: string;
  desc: string;
  cmd: string;
  brew_package: string;
  optional?: boolean;
}

export type DepUiState =
  | { kind: "installed"; version: string }
  | { kind: "update"; version: string; latest: string }
  | { kind: "missing" }
  | { kind: "installing"; detail: string };

export function DepRow({
  dep,
  state,
  onInstall,
  onUpdate,
}: {
  dep: DepDescriptor;
  state: DepUiState;
  onInstall?: () => void;
  onUpdate?: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 14px",
        borderRadius: 10,
        border: "0.5px solid var(--line)",
        background: "var(--window)",
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: "var(--panel-2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-2)",
          flexShrink: 0,
        }}
      >
        <I.package width={16} height={16} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600 }}>{dep.name}</div>
          <code style={{ fontSize: 11, color: "var(--text-3)" }}>{dep.id}</code>
          {dep.optional && <Pill>Optional</Pill>}
        </div>
        <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 2 }}>
          {dep.desc}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 6,
          minWidth: 130,
        }}
      >
        {state.kind === "installed" && (
          <>
            <Pill tone="good">
              <I.check width={10} height={10} /> Installed
            </Pill>
            <div
              className="mono"
              style={{ fontSize: 10.5, color: "var(--text-3)" }}
            >
              {state.version}
            </div>
          </>
        )}
        {state.kind === "update" && (
          <>
            <Pill tone="warn">Update available</Pill>
            <div
              className="mono"
              style={{ fontSize: 10.5, color: "var(--text-3)" }}
            >
              {state.version} → {state.latest}
            </div>
          </>
        )}
        {state.kind === "missing" && <Pill tone="bad">Not installed</Pill>}
        {state.kind === "installing" && (
          <>
            <Pill tone="accent">
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: "currentColor",
                  animation: "whisperize-pulse 1s ease-in-out infinite",
                }}
              />
              Installing
            </Pill>
            <div
              className="mono"
              style={{ fontSize: 10.5, color: "var(--text-3)" }}
            >
              {state.detail}
            </div>
          </>
        )}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        {state.kind === "missing" && (
          <Btn variant="primary" size="sm" onClick={onInstall}>
            Install with Homebrew
          </Btn>
        )}
        {state.kind === "update" && (
          <Btn variant="primary" size="sm" onClick={onUpdate}>
            Update
          </Btn>
        )}
        {state.kind === "installed" && (
          <Btn size="sm" icon={<I.refresh width={11} height={11} />} />
        )}
      </div>
      <style>{`@keyframes whisperize-pulse { 0%,100% { opacity: 1 } 50% { opacity: 0.4 } }`}</style>
    </div>
  );
}

export const DEPS: DepDescriptor[] = [
  {
    id: "ffmpeg",
    name: "FFmpeg",
    desc: "Audio extraction and format conversion",
    cmd: "brew install ffmpeg",
    brew_package: "ffmpeg",
  },
  {
    id: "yt-dlp",
    name: "yt-dlp",
    desc: "Download videos from YouTube, Meet, and Facebook",
    cmd: "brew install yt-dlp",
    brew_package: "yt-dlp",
  },
  {
    id: "whisper-cli",
    name: "whisper.cpp",
    desc: "On-device speech recognition, native to Apple Silicon",
    cmd: "brew install whisper-cpp",
    brew_package: "whisper-cpp",
  },
];
