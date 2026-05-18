import { useEffect, useMemo, useState } from "react";
import { Btn } from "./lib/atoms";
import { I } from "./lib/icons";
import { cmd, isTauri, on } from "./lib/bridge";
import {
  PIPELINE_LOGS,
  SAMPLE_HISTORY,
  SAMPLE_JOB,
  SAMPLE_MODELS,
} from "./lib/fixtures";
import { Sidebar } from "./components/Sidebar";
import type { TerminalLine } from "./components/TerminalStream";
import { PIPELINE } from "./components/PipelineSteps";
import { InboxReady } from "./views/InboxReady";
import { InboxProcessing } from "./views/InboxProcessing";
import { InboxDone } from "./views/InboxDone";
import { HistoryView } from "./views/HistoryView";
import { ModelsView } from "./views/ModelsView";
import { PrefsView } from "./views/PrefsView";
import { DiagnosticsView } from "./views/DiagnosticsView";
import { SetupWizard } from "./views/SetupWizard";
import { ACCENTS, FONTS, useApp } from "./state/store";
import type {
  HardwareInfo,
  JobSnapshot,
  JobSource,
  Prefs,
  Scene,
} from "./state/types";
import { DEPS } from "./components/DepRow";
import type { DepUiState } from "./components/DepRow";

export default function App() {
  const prefs = useApp((s) => s.prefs);
  const setPrefs = useApp((s) => s.setPrefs);
  const page = useApp((s) => s.page);
  const setPage = useApp((s) => s.setPage);
  const scene = useApp((s) => s.scene);
  const setScene = useApp((s) => s.setScene);
  const format = useApp((s) => s.format);
  const setFormat = useApp((s) => s.setFormat);
  const history = useApp((s) => s.history);
  const setHistory = useApp((s) => s.setHistory);
  const setModels = useApp((s) => s.setModels);
  const deps = useApp((s) => s.deps);
  const setDeps = useApp((s) => s.setDeps);

  const [hardware, setHardware] = useState<HardwareInfo | null>(null);
  const [job, setJob] = useState<JobSnapshot>(SAMPLE_JOB);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([
    { tone: "dim", text: "# Waiting for install command…" },
  ]);
  const [installing, setInstalling] = useState(false);
  const [installingState, setInstallingState] = useState<
    Record<string, DepUiState | undefined>
  >({});

  // Apply tweaks to <html>
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = prefs.theme;
    html.dataset.density = prefs.density;
    const a = ACCENTS[prefs.accent] ?? ACCENTS.indigo;
    html.style.setProperty("--accent", a.hex);
    html.style.setProperty("--accent-h", String(a.h));
    html.style.setProperty(
      "--accent-2",
      `oklch(${prefs.theme === "dark" ? "0.28" : "0.95"} 0.04 ${a.h})`,
    );
    const f = FONTS[prefs.font] ?? FONTS.inter;
    html.style.setProperty("--font-ui", f.ui);
  }, [prefs.theme, prefs.density, prefs.accent, prefs.font]);

  // ── Initial load from backend (or mocks when not in Tauri) ──
  useEffect(() => {
    if (!isTauri) {
      setModels(SAMPLE_MODELS);
      setHistory(SAMPLE_HISTORY);
      setDeps([
        {
          id: "ffmpeg",
          installed: true,
          version: "6.1.1",
          path: "/opt/homebrew/bin/ffmpeg",
          brew_installed: true,
          latest: "6.1.1",
        },
        {
          id: "yt-dlp",
          installed: true,
          version: "2025.05.12",
          path: "/opt/homebrew/bin/yt-dlp",
          brew_installed: true,
          latest: "2025.05.12",
        },
        {
          id: "whisper-cli",
          installed: true,
          version: "1.7.4",
          path: "/opt/homebrew/bin/whisper-cli",
          brew_installed: true,
          latest: "1.7.4",
        },
      ]);
      setHardware({
        cpu_brand: "Apple M3 Pro (mock)",
        cores: 18,
        ram_gb: 18,
        metal_available: true,
      });
      return;
    }

    (async () => {
      let loadedPrefs = prefs;
      try {
        loadedPrefs = await cmd.getPrefs();
        setPrefs(loadedPrefs);
      } catch (e) {
        console.warn("getPrefs failed:", e);
      }

      let loadedModels: typeof useApp extends never
        ? never
        : Awaited<ReturnType<typeof cmd.listModels>> = [];
      try {
        loadedModels = await cmd.listModels();
        setModels(loadedModels);
      } catch (e) {
        console.warn("listModels failed:", e);
      }
      try {
        setHistory(await cmd.listHistory());
      } catch (e) {
        console.warn("listHistory failed:", e);
      }
      let loadedDeps: Awaited<ReturnType<typeof cmd.checkDependencies>> = [];
      try {
        loadedDeps = await cmd.checkDependencies();
        setDeps(loadedDeps);
      } catch (e) {
        console.warn("checkDependencies failed:", e);
      }
      try {
        setHardware(await cmd.detectHardware());
      } catch (e) {
        console.warn("detectHardware failed:", e);
      }

      // Auto-trigger Setup wizard when prerequisites are missing.
      const depsMissing = loadedDeps.some((d) => !d.installed);
      const activeModel = loadedModels.find(
        (m) => m.id === loadedPrefs.active_model_id,
      );
      const installedModels = loadedModels.filter((m) => m.installed);
      const noUsableModel =
        !activeModel?.installed && installedModels.length === 0;

      if (depsMissing || noUsableModel) {
        setScene("setup");
      } else if (!activeModel?.installed && installedModels.length > 0) {
        // Fallback: switch active to a model the user actually has on disk.
        const fallback = installedModels[0];
        const nextPrefs = { ...loadedPrefs, active_model_id: fallback.id };
        setPrefs({ active_model_id: fallback.id });
        try {
          await cmd.setPrefs(nextPrefs);
        } catch {
          // best-effort
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Job event listener ──
  useEffect(() => {
    if (!isTauri) return;
    let unlisten: (() => void) | undefined;
    on.job((e) => {
      switch (e.type) {
        case "created":
          setJob(e.payload.snapshot);
          setScene("processing");
          break;
        case "step":
          setJob((j) =>
            j.id === e.payload.job_id
              ? { ...j, active_step: e.payload.step_index, progress: 0 }
              : j,
          );
          break;
        case "progress":
          setJob((j) =>
            j.id === e.payload.job_id
              ? {
                  ...j,
                  active_step: e.payload.step_index,
                  progress: e.payload.progress,
                  last_log_line: e.payload.message,
                  eta_sec: e.payload.eta_sec,
                }
              : j,
          );
          break;
        case "log":
          setJob((j) =>
            j.id === e.payload.job_id
              ? { ...j, last_log_line: e.payload.line }
              : j,
          );
          break;
        case "done":
          setJob((j) =>
            j.id === e.payload.job_id
              ? {
                  ...j,
                  state: "done",
                  progress: 100,
                  output_files: e.payload.output_files,
                  stats: e.payload.stats,
                }
              : j,
          );
          setScene("done");
          // refresh history
          cmd
            .listHistory()
            .then(setHistory)
            .catch(() => {});
          break;
        case "failed":
          setJob((j) =>
            j.id === e.payload.job_id
              ? { ...j, state: "failed", error: e.payload.error }
              : j,
          );
          break;
        case "cancelled":
          setJob((j) =>
            j.id === e.payload.job_id ? { ...j, state: "cancelled" } : j,
          );
          setScene("ready");
          break;
      }
    }).then((u) => {
      unlisten = u;
    });
    return () => unlisten?.();
  }, [setScene, setHistory]);

  // ── Install event listener ──
  useEffect(() => {
    if (!isTauri) return;
    let u1: (() => void) | undefined;
    let u2: (() => void) | undefined;
    let u3: (() => void) | undefined;
    on.installStdout((line) => {
      setTerminalLines((prev) => [
        ...prev,
        { text: line.line, tone: line.tone },
      ]);
    }).then((u) => (u1 = u));
    on.installDone((p) => {
      setInstalling(false);
      setInstallingState({});
      setDeps(p.results);
    }).then((u) => (u2 = u));
    on.installFailed((p) => {
      setInstalling(false);
      setInstallingState({});
      setTerminalLines((prev) => [
        ...prev,
        { text: "Error: " + p.error, tone: "bad" },
      ]);
    }).then((u) => (u3 = u));
    return () => {
      u1?.();
      u2?.();
      u3?.();
    };
  }, [setDeps]);

  // ── Sync prefs to backend ──
  const applyPrefs = async (patch: Partial<Prefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    if (isTauri) {
      try {
        await cmd.setPrefs(next);
      } catch (e) {
        console.warn("setPrefs failed:", e);
      }
    }
  };

  // ── Job start ──
  const startJob = async (source: JobSource) => {
    if (!isTauri) {
      // mock animation
      setScene("processing");
      setJob({
        ...SAMPLE_JOB,
        source,
        provider: source.kind === "url" ? (source.provider ?? "other") : "file",
        title:
          source.kind === "file"
            ? (source.path.split("/").pop() ?? "Local file")
            : "YouTube — Designing Calm Software",
        active_step: 0,
        progress: 0,
        state: "running",
      });
      return;
    }
    try {
      await cmd.startJob(source, {
        model_id: prefs.active_model_id,
        language: prefs.language_hints[0] ?? null,
        formats: [prefs.default_format, "txt"],
        output_dir: null,
        speed_2x: false,
        trim_trailing_silence: true,
        keep_intermediate: prefs.keep_intermediate,
      });
      setScene("processing");
    } catch (e) {
      console.error("startJob failed:", e);
    }
  };

  const cancelJob = async () => {
    if (isTauri && job.id) {
      try {
        await cmd.cancelJob(job.id);
      } catch (e) {
        console.warn("cancelJob failed:", e);
      }
    }
    setScene("ready");
  };

  // ── Mock pipeline animation (when not in Tauri or no real job) ──
  useEffect(() => {
    if (isTauri) return;
    if (scene !== "processing") return;
    const id = setInterval(() => {
      setJob((j) => {
        const stepId = PIPELINE[j.active_step].id;
        const stepLogs = PIPELINE_LOGS[stepId] ?? [];
        const newProg =
          j.progress + (j.active_step === 2 ? 1.6 : 3.2) + Math.random() * 2;
        if (newProg >= 100) {
          if (j.active_step >= PIPELINE.length - 1) {
            return { ...j, progress: 100, state: "done" };
          }
          const nextStepId = PIPELINE[j.active_step + 1].id;
          return {
            ...j,
            active_step: j.active_step + 1,
            progress: 0,
            last_log_line: (PIPELINE_LOGS[nextStepId] ?? [""])[0],
          };
        }
        const logIdx = Math.floor((newProg / 100) * stepLogs.length);
        return {
          ...j,
          progress: newProg,
          last_log_line:
            stepLogs[Math.min(logIdx, Math.max(0, stepLogs.length - 1))] ?? "",
        };
      });
    }, 220);
    return () => clearInterval(id);
  }, [scene]);

  // ── Install all ──
  const onInstallAll = async () => {
    const missing = DEPS.filter((d) => {
      const s = deps.find((dd) => dd.id === d.id);
      return !s || !s.installed;
    });
    if (missing.length === 0) return;
    setInstalling(true);
    setInstallingState(
      Object.fromEntries(
        missing.map((m) => [m.id, { kind: "installing", detail: "Queued…" }]),
      ),
    );
    setTerminalLines([
      {
        tone: "prompt",
        text: "brew install " + missing.map((m) => m.brew_package).join(" "),
      },
    ]);
    if (!isTauri) {
      // mock streaming
      const lines: TerminalLine[] = [];
      for (const m of missing) {
        lines.push({ tone: "good", text: `==> Fetching ${m.brew_package}` });
        lines.push({
          tone: "dim",
          text: `==> Pouring ${m.brew_package}--latest.arm64.bottle.tar.gz`,
        });
        await new Promise((r) => setTimeout(r, 500));
        setTerminalLines((prev) => [...prev, ...lines.splice(0, 2)]);
        setInstallingState((s) => ({ ...s, [m.id]: undefined }));
        setDeps([
          ...deps.filter((d) => d.id !== m.id),
          {
            id: m.id,
            installed: true,
            version: "1.0.0",
            path: `/opt/homebrew/bin/${m.id}`,
            brew_installed: true,
            latest: "1.0.0",
          },
        ]);
      }
      setTerminalLines((prev) => [
        ...prev,
        { tone: "good", text: "✓ All packages installed." },
      ]);
      setInstalling(false);
      return;
    }
    try {
      await cmd.installDependencies(missing.map((m) => m.brew_package));
    } catch (e) {
      setInstalling(false);
      setInstallingState({});
      console.error("installDependencies failed:", e);
    }
  };

  // ── Job preview text load ──
  useEffect(() => {
    if (scene !== "done") return;
    if (!job.output_files.length) {
      setPreviewText(null);
      return;
    }
    if (!isTauri) {
      setPreviewText(null);
      return;
    }
    const ext = format === "txt" ? ".txt" : format === "vtt" ? ".vtt" : ".srt";
    const path =
      job.output_files.find((f) => f.toLowerCase().endsWith(ext)) ??
      job.output_files[0];
    cmd
      .readSubtitleFile(path)
      .then(setPreviewText)
      .catch(() => setPreviewText(null));
  }, [scene, format, job.output_files]);

  // ── Active model label for sidebar ──
  const activeModelLabel = useMemo(() => {
    const m = useApp
      .getState()
      .models.find((m) => m.id === prefs.active_model_id);
    return m?.filename ?? prefs.active_model_id;
  }, [prefs.active_model_id]);

  // ── Page content ──
  let content: React.ReactNode = null;
  const isInbox = page === "inbox";
  if (isInbox && scene === "ready") {
    content = <InboxReady onStart={startJob} />;
  } else if (isInbox && scene === "processing") {
    content = (
      <InboxProcessing
        job={job}
        onCancel={cancelJob}
        modelLabel={prefs.active_model_id}
        langLabel={prefs.language_hints[0] ?? "auto"}
        queue={[]}
      />
    );
  } else if (isInbox && scene === "done") {
    const doneItem =
      history[0] ??
      ({
        id: job.id,
        job_id: job.id,
        source_kind: job.source.kind,
        source_value:
          job.source.kind === "url" ? job.source.url : job.source.path,
        provider: job.provider,
        title: job.title,
        duration_sec: job.duration_sec,
        model_id: prefs.active_model_id,
        language: prefs.language_hints[0] ?? null,
        output_dir: prefs.save_location,
        output_files: job.output_files,
        word_count: job.stats?.word_count ?? null,
        segment_count: job.stats?.segment_count ?? null,
        avg_confidence: job.stats?.avg_confidence ?? null,
        started_at: job.started_at,
        finished_at: job.finished_at ?? Date.now(),
        run_time_sec: job.stats?.run_time_sec ?? null,
      } as const);
    content = (
      <InboxDone
        item={doneItem}
        format={format}
        onFormat={setFormat}
        previewText={previewText}
        onShowFiles={() => {
          if (isTauri && doneItem.output_dir)
            cmd.openInFinder(doneItem.output_dir).catch(() => {});
        }}
      />
    );
  } else if (page === "history") {
    content = <HistoryView />;
  } else if (page === "models") {
    content = (
      <ModelsView
        onDownload={(id) => isTauri && cmd.downloadModel(id).catch(() => {})}
      />
    );
  } else if (page === "diag") {
    content = (
      <DiagnosticsView
        hardware={hardware}
        onRecheck={() =>
          isTauri &&
          cmd
            .checkDependencies()
            .then(setDeps)
            .catch(() => {})
        }
        installedModels={useApp
          .getState()
          .models.filter((m) => m.installed)
          .map((m) => ({
            name: m.filename,
            size_bytes: m.size_bytes,
            is_default: m.is_default,
          }))}
      />
    );
  } else if (page === "prefs") {
    content = <PrefsView onChange={applyPrefs} />;
  }

  return (
    <div className="mac">
      <div className="titlebar" data-tauri-drag-region>
        <div className="spacer" />
        {import.meta.env.DEV && isInbox && (
          <div className="seg" title="Demo scene (dev only)">
            {(["ready", "processing", "done"] as Scene[]).map((s) => (
              <button
                key={s}
                aria-pressed={scene === s}
                onClick={() => setScene(s)}
              >
                {s[0].toUpperCase() + s.slice(1)}
              </button>
            ))}
            <button
              aria-pressed={scene === "setup"}
              onClick={() => setScene("setup")}
            >
              Setup
            </button>
          </div>
        )}
        <Btn
          size="sm"
          icon={<I.refresh width={11} height={11} />}
          variant="ghost"
        />
      </div>

      <div className="body">
        <Sidebar
          page={page}
          onPage={setPage}
          badges={{ inbox: scene === "processing" ? "1" : undefined }}
          activeModelLabel={activeModelLabel}
        />
        <div
          style={{
            flex: 1,
            overflow: "auto",
            padding: 20,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {content}
        </div>
      </div>

      {scene === "setup" && (
        <SetupWizard
          onFinish={() => setScene("ready")}
          onInstallAll={onInstallAll}
          installing={installing}
          terminalLines={terminalLines}
          installingState={installingState}
        />
      )}
    </div>
  );
}
