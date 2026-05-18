import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  DepStatus,
  HardwareInfo,
  HistoryItem,
  InstallStdoutLine,
  JobDonePayload,
  JobFailedPayload,
  JobLogPayload,
  JobOptions,
  JobProgressPayload,
  JobSnapshot,
  JobSource,
  JobStepPayload,
  ModelDownloadProgress,
  ModelInfo,
  Prefs,
} from "../state/types";

const isTauri =
  typeof (globalThis as { __TAURI_INTERNALS__?: unknown })
    .__TAURI_INTERNALS__ !== "undefined";

const safeInvoke = async <T>(
  cmd: string,
  args?: Record<string, unknown>,
): Promise<T> => {
  if (!isTauri) {
    throw new Error(`Tauri command "${cmd}" called outside Tauri runtime`);
  }
  return invoke<T>(cmd, args);
};

export const cmd = {
  // dependencies
  checkDependencies: () => safeInvoke<DepStatus[]>("check_dependencies"),
  installDependencies: (ids: string[]) =>
    safeInvoke<string>("install_dependencies", { ids }),
  cancelInstall: (installId: string) =>
    safeInvoke<void>("cancel_install", { installId }),

  // jobs
  startJob: (source: JobSource, options: JobOptions) =>
    safeInvoke<string>("start_job", { source, options }),
  cancelJob: (jobId: string) => safeInvoke<void>("cancel_job", { jobId }),
  listJobs: () => safeInvoke<JobSnapshot[]>("list_jobs"),
  getJob: (jobId: string) => safeInvoke<JobSnapshot>("get_job", { jobId }),

  // models
  listModels: () => safeInvoke<ModelInfo[]>("list_models"),
  downloadModel: (modelId: string) =>
    safeInvoke<string>("download_model", { modelId }),
  deleteModel: (modelId: string) =>
    safeInvoke<void>("delete_model", { modelId }),
  setActiveModel: (modelId: string) =>
    safeInvoke<void>("set_active_model", { modelId }),

  // preferences
  getPrefs: () => safeInvoke<Prefs>("get_prefs"),
  setPrefs: (prefs: Prefs) => safeInvoke<void>("set_prefs", { prefs }),

  // history
  listHistory: (limit?: number) =>
    safeInvoke<HistoryItem[]>("list_history", { limit }),
  deleteHistoryItem: (id: string) =>
    safeInvoke<void>("delete_history_item", { id }),
  openInFinder: (path: string) => safeInvoke<void>("open_in_finder", { path }),
  readSubtitleFile: (path: string) =>
    safeInvoke<string>("read_subtitle_file", { path }),

  // system
  detectHardware: () => safeInvoke<HardwareInfo>("detect_hardware"),
  pickFile: () => safeInvoke<string | null>("pick_file"),
  pickFolder: () => safeInvoke<string | null>("pick_folder"),
  pasteFromClipboard: () => safeInvoke<string>("paste_from_clipboard"),
};

export type JobStatePayload = {
  job_id: string;
  state: "queued" | "running" | "done" | "failed" | "cancelled";
};

export type JobEvent =
  | { type: "created"; payload: { job_id: string; snapshot: JobSnapshot } }
  | { type: "state"; payload: JobStatePayload }
  | { type: "step"; payload: JobStepPayload }
  | { type: "progress"; payload: JobProgressPayload }
  | { type: "log"; payload: JobLogPayload }
  | { type: "done"; payload: JobDonePayload }
  | { type: "failed"; payload: JobFailedPayload }
  | { type: "cancelled"; payload: { job_id: string } };

const noop = async (): Promise<UnlistenFn> => () => {};

const safeListen = <T>(event: string, handler: (payload: T) => void) =>
  isTauri ? listen<T>(event, (e) => handler(e.payload)) : noop();

export const on = {
  job: (handler: (e: JobEvent) => void) =>
    Promise.all([
      safeListen<{ job_id: string; snapshot: JobSnapshot }>(
        "job:created",
        (p) => handler({ type: "created", payload: p }),
      ),
      safeListen<JobStatePayload>("job:state", (p) =>
        handler({ type: "state", payload: p }),
      ),
      safeListen<JobStepPayload>("job:step", (p) =>
        handler({ type: "step", payload: p }),
      ),
      safeListen<JobProgressPayload>("job:progress", (p) =>
        handler({ type: "progress", payload: p }),
      ),
      safeListen<JobLogPayload>("job:log", (p) =>
        handler({ type: "log", payload: p }),
      ),
      safeListen<JobDonePayload>("job:done", (p) =>
        handler({ type: "done", payload: p }),
      ),
      safeListen<JobFailedPayload>("job:failed", (p) =>
        handler({ type: "failed", payload: p }),
      ),
      safeListen<{ job_id: string }>("job:cancelled", (p) =>
        handler({ type: "cancelled", payload: p }),
      ),
    ]).then((unsubs) => () => unsubs.forEach((u) => u())),
  installStdout: (handler: (line: InstallStdoutLine) => void) =>
    safeListen<InstallStdoutLine>("install:stdout", handler),
  installDone: (
    handler: (payload: { install_id: string; results: DepStatus[] }) => void,
  ) =>
    safeListen<{ install_id: string; results: DepStatus[] }>(
      "install:done",
      handler,
    ),
  installFailed: (
    handler: (payload: { install_id: string; error: string }) => void,
  ) =>
    safeListen<{ install_id: string; error: string }>(
      "install:failed",
      handler,
    ),
  modelProgress: (handler: (payload: ModelDownloadProgress) => void) =>
    safeListen<ModelDownloadProgress>("model:download:progress", handler),
  modelDone: (handler: (payload: { model_id: string; path: string }) => void) =>
    safeListen<{ model_id: string; path: string }>(
      "model:download:done",
      handler,
    ),
  depsChanged: (handler: (deps: DepStatus[]) => void) =>
    safeListen<DepStatus[]>("deps:changed", handler),
};

export { isTauri };
