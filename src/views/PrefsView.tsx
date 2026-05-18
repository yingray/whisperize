import { Btn, Card, Section } from "../lib/atoms";
import { I } from "../lib/icons";
import { ACCENTS, FONTS, useApp } from "../state/store";
import type {
  AccentKey,
  Density,
  FontKey,
  Prefs,
  SubFormat,
  Theme,
} from "../state/types";

const selectStyle: React.CSSProperties = {
  padding: "4px 22px 4px 8px",
  background: "var(--panel)",
  border: "0.5px solid var(--line-2)",
  borderRadius: 5,
  fontSize: 12,
  color: "var(--text)",
  fontFamily: "inherit",
  appearance: "none",
  backgroundImage:
    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'><path fill='gray' d='M0 0h10L5 6z'/></svg>\")",
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 8px center",
};

function PrefRow({
  label,
  value,
  hint,
  last,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  last?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 2px",
        borderBottom: last ? 0 : "0.5px solid var(--line)",
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12.5 }}>{label}</div>
        {hint && (
          <div style={{ fontSize: 11, color: "var(--text-3)", marginTop: 2 }}>
            {hint}
          </div>
        )}
      </div>
      {value}
    </div>
  );
}

function Toggle({
  on,
  onChange,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      style={{
        width: 32,
        height: 18,
        borderRadius: 999,
        border: 0,
        padding: 0,
        background: on ? "#34c759" : "oklch(from var(--text) l c h / 0.18)",
        position: "relative",
        cursor: "default",
      }}
    >
      <i
        style={{
          position: "absolute",
          top: 2,
          left: on ? 16 : 2,
          width: 14,
          height: 14,
          borderRadius: "50%",
          background: "#fff",
          boxShadow: "0 1px 2px rgba(0,0,0,0.25)",
          transition: "left 0.15s",
        }}
      />
    </button>
  );
}

export function PrefsView({
  onChange,
}: {
  onChange: (patch: Partial<Prefs>) => void;
}) {
  const prefs = useApp((s) => s.prefs);
  const numericInputStyle: React.CSSProperties = {
    width: 60,
    padding: "4px 8px",
    textAlign: "right",
    background: "var(--panel)",
    border: "0.5px solid var(--line-2)",
    borderRadius: 5,
    fontFamily: "var(--font-mono)",
    fontSize: 12,
    color: "var(--text)",
  };
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
        maxWidth: 720,
      }}
    >
      <div>
        <div style={{ fontSize: 22, fontWeight: 700 }}>Preferences</div>
      </div>

      <Section title="Appearance">
        <Card>
          <PrefRow
            label="Theme"
            value={
              <div className="seg">
                {(["light", "dark"] as Theme[]).map((t) => (
                  <button
                    key={t}
                    aria-pressed={prefs.theme === t}
                    onClick={() => onChange({ theme: t })}
                  >
                    {t === "light" ? "Light" : "Dark"}
                  </button>
                ))}
              </div>
            }
          />
          <PrefRow
            label="Density"
            value={
              <div className="seg">
                {(["compact", "regular", "comfy"] as Density[]).map((d) => (
                  <button
                    key={d}
                    aria-pressed={prefs.density === d}
                    onClick={() => onChange({ density: d })}
                  >
                    {d[0].toUpperCase() + d.slice(1)}
                  </button>
                ))}
              </div>
            }
          />
          <PrefRow
            label="Accent"
            value={
              <div style={{ display: "flex", gap: 6 }}>
                {(Object.keys(ACCENTS) as AccentKey[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-label={k}
                    onClick={() => onChange({ accent: k })}
                    style={{
                      width: 26,
                      height: 22,
                      borderRadius: 5,
                      border:
                        prefs.accent === k
                          ? "1.5px solid var(--text)"
                          : "0.5px solid var(--line-2)",
                      background: ACCENTS[k].hex,
                      cursor: "default",
                    }}
                  />
                ))}
              </div>
            }
          />
          <PrefRow
            label="Font"
            value={
              <select
                value={prefs.font}
                onChange={(e) => onChange({ font: e.target.value as FontKey })}
                style={selectStyle}
              >
                {(Object.keys(FONTS) as FontKey[]).map((k) => (
                  <option key={k} value={k}>
                    {FONTS[k].label}
                  </option>
                ))}
              </select>
            }
            last
          />
        </Card>
      </Section>

      <Section title="Output">
        <Card>
          <PrefRow
            label="Default format"
            value={
              <div className="seg">
                {(["srt", "txt", "vtt", "json"] as SubFormat[]).map((f) => (
                  <button
                    key={f}
                    aria-pressed={prefs.default_format === f}
                    onClick={() => onChange({ default_format: f })}
                  >
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
            }
          />
          <PrefRow
            label="Save location"
            value={
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <code style={{ fontSize: 12 }}>{prefs.save_location}</code>
                <Btn
                  size="sm"
                  variant="ghost"
                  icon={<I.folder width={11} height={11} />}
                >
                  Choose…
                </Btn>
              </div>
            }
          />
          <PrefRow
            label="Open subtitles when done"
            value={
              <Toggle
                on={prefs.open_when_done}
                onChange={(v) => onChange({ open_when_done: v })}
              />
            }
          />
          <PrefRow
            label="Max characters per line"
            value={
              <input
                type="number"
                value={prefs.max_chars_per_line}
                onChange={(e) =>
                  onChange({ max_chars_per_line: Number(e.target.value) })
                }
                style={numericInputStyle}
              />
            }
            last
          />
        </Card>
      </Section>

      <Section title="Downloads">
        <Card>
          <PrefRow
            label="Max link quality"
            value={
              <select
                value={prefs.max_link_quality}
                onChange={(e) =>
                  onChange({
                    max_link_quality: e.target
                      .value as Prefs["max_link_quality"],
                  })
                }
                style={selectStyle}
              >
                <option value="360p">
                  360p (saves bandwidth — audio still fine)
                </option>
                <option value="480p">480p</option>
                <option value="720p">720p</option>
              </select>
            }
          />
          <PrefRow
            label="Use browser cookies"
            value={
              <select
                value={prefs.browser_cookies}
                onChange={(e) =>
                  onChange({
                    browser_cookies: e.target.value as Prefs["browser_cookies"],
                  })
                }
                style={selectStyle}
              >
                <option value="">None</option>
                <option value="chrome">Chrome</option>
                <option value="safari">Safari</option>
                <option value="firefox">Firefox</option>
              </select>
            }
            hint="Needed for private links that require a sign-in."
          />
          <PrefRow
            label="Concurrent downloads"
            value={
              <input
                type="number"
                value={prefs.concurrent_downloads}
                onChange={(e) =>
                  onChange({ concurrent_downloads: Number(e.target.value) })
                }
                style={numericInputStyle}
              />
            }
            last
          />
        </Card>
      </Section>

      <Section title="Advanced">
        <Card>
          <PrefRow
            label="Auto VAD segmentation"
            value={
              <Toggle
                on={prefs.auto_vad}
                onChange={(v) => onChange({ auto_vad: v })}
              />
            }
            hint="Run Silero VAD before whisper.cpp for cleaner segments."
          />
          <PrefRow
            label="Language hints"
            value={
              <input
                type="text"
                value={prefs.language_hints.join(",")}
                onChange={(e) =>
                  onChange({
                    language_hints: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                style={{
                  width: 100,
                  padding: "4px 8px",
                  background: "var(--panel)",
                  border: "0.5px solid var(--line-2)",
                  borderRadius: 5,
                  fontFamily: "var(--font-mono)",
                  fontSize: 12,
                  color: "var(--text)",
                }}
              />
            }
            hint="Comma-separated ISO 639-1 codes."
          />
          <PrefRow
            label="Keep intermediate audio"
            value={
              <Toggle
                on={prefs.keep_intermediate}
                onChange={(v) => onChange({ keep_intermediate: v })}
              />
            }
          />
          <PrefRow
            label="Max concurrent jobs"
            value={
              <input
                type="number"
                min={1}
                max={10}
                value={prefs.max_concurrent_jobs}
                onChange={(e) =>
                  onChange({
                    max_concurrent_jobs: Math.max(
                      1,
                      Math.min(10, Number(e.target.value) || 1),
                    ),
                  })
                }
                style={numericInputStyle}
              />
            }
            hint="Pipelines running in parallel. Increasing takes effect immediately; lowering applies on next launch."
            last
          />
        </Card>
      </Section>
    </div>
  );
}
