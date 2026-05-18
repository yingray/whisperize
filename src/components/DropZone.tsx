import { useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { Btn, Pill } from "../lib/atoms";
import { I } from "../lib/icons";
import { PROVIDER_LABEL, PROVIDER_LOGOS } from "../lib/providers";
import { detectProvider, type ParsedInput } from "../lib/url-detect";
import { isTauri } from "../lib/bridge";
import type { Density, JobSource } from "../state/types";

export function DropZone({
  density,
  onSubmit,
}: {
  density: Density;
  onSubmit: (source: JobSource) => void;
}) {
  const [hover, setHover] = useState(false);
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<ParsedInput | null>(null);

  useEffect(() => {
    setParsed(detectProvider(text));
  }, [text]);

  // Tauri webview file-drop — webview's native drag events do not expose paths,
  // we have to use Tauri's onDragDropEvent.
  useEffect(() => {
    if (!isTauri) return;
    let unlisten: (() => void) | undefined;
    getCurrentWebview()
      .onDragDropEvent((e) => {
        if (e.payload.type === "over" || e.payload.type === "enter") {
          setHover(true);
        } else if (e.payload.type === "leave") {
          setHover(false);
        } else if (e.payload.type === "drop") {
          setHover(false);
          const path = e.payload.paths?.[0];
          if (path) onSubmit({ kind: "file", path });
        }
      })
      .then((u) => (unlisten = u));
    return () => unlisten?.();
  }, [onSubmit]);

  const submit = () => {
    if (parsed)
      onSubmit({ kind: "url", url: parsed.value, provider: parsed.provider });
    else if (text.trim())
      onSubmit({ kind: "url", url: text.trim(), provider: "other" });
  };

  const pickFile = async () => {
    if (!isTauri) return;
    const picked = await open({
      multiple: false,
      filters: [
        {
          name: "Audio / Video",
          extensions: [
            "mp3",
            "mp4",
            "wav",
            "m4a",
            "mov",
            "webm",
            "mkv",
            "aac",
            "flac",
          ],
        },
      ],
    });
    if (typeof picked === "string" && picked) {
      onSubmit({ kind: "file", path: picked });
    }
  };

  return (
    <div
      style={{
        border: "1.5px dashed " + (hover ? "var(--accent)" : "var(--line-2)"),
        background: hover
          ? "oklch(from var(--accent) 0.97 0.04 h)"
          : "oklch(from var(--window) calc(l - 0.005) c h)",
        borderRadius: "var(--r-xl)",
        padding: density === "compact" ? "24px 22px" : "34px 28px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
        transition: "all 0.15s",
        position: "relative",
      }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          background: "var(--accent-2)",
          color: "var(--accent)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <I.upload width={22} height={22} />
      </div>
      <div
        style={{
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 600 }}>
          Drop a file or paste a link
        </div>
        <div style={{ fontSize: 12.5, color: "var(--text-2)" }}>
          Supports <code>mp3</code> · <code>mp4</code> · <code>wav</code> ·{" "}
          <code>m4a</code> · YouTube · Google Meet · Facebook
        </div>
      </div>

      <div
        style={{
          marginTop: 8,
          width: "100%",
          maxWidth: 560,
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: 4,
          paddingLeft: 12,
          height: 40,
          background: "var(--window)",
          border: "0.5px solid var(--line-2)",
          borderRadius: 10,
          boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
        }}
      >
        <span style={{ color: "var(--text-3)", display: "inline-flex" }}>
          {parsed ? (
            PROVIDER_LOGOS[parsed.provider]
          ) : (
            <I.link width={14} height={14} />
          )}
        </span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="Paste a YouTube, Meet, or Facebook link…"
          style={{
            flex: 1,
            border: 0,
            outline: 0,
            background: "transparent",
            fontFamily: "inherit",
            fontSize: 13,
            color: "var(--text)",
          }}
        />
        {parsed && (
          <Pill tone="accent" style={{ marginRight: 4 }}>
            {PROVIDER_LABEL[parsed.provider]}
          </Pill>
        )}
        <Btn
          variant="primary"
          size="sm"
          onClick={submit}
          disabled={!text.trim()}
        >
          Start
        </Btn>
      </div>

      <div
        style={{
          fontSize: 11,
          color: "var(--text-3)",
          display: "flex",
          gap: 8,
          marginTop: 2,
        }}
      >
        <span>or</span>
        <button
          type="button"
          onClick={pickFile}
          style={{
            background: "none",
            border: 0,
            color: "var(--accent)",
            font: "inherit",
            cursor: "default",
            padding: 0,
          }}
        >
          Choose a file…
        </button>
        <span>·</span>
        <span>
          Press <span className="kbd">⌘V</span> to paste a link from the
          clipboard
        </span>
      </div>
    </div>
  );
}
