export type Theme = "light" | "dark";
export type Density = "compact" | "regular" | "comfy";
export type AccentKey = "indigo" | "blue" | "teal" | "rose";
export type FontKey = "inter" | "plex" | "sf" | "noto";
export type Scene = "setup" | "ready" | "processing" | "done";
export type PageId = "inbox" | "history" | "models" | "diag" | "prefs";
export type SubFormat = "srt" | "txt" | "vtt" | "json";
export type Provider = "youtube" | "meet" | "facebook" | "file" | "other";

export interface Prefs {
  theme: Theme;
  density: Density;
  accent: AccentKey;
  font: FontKey;
  default_format: SubFormat;
  save_location: string;
  open_when_done: boolean;
  max_chars_per_line: number;
  max_link_quality: "360p" | "480p" | "720p";
  browser_cookies: "" | "chrome" | "safari" | "firefox";
  concurrent_downloads: number;
  auto_vad: boolean;
  language_hints: string[];
  keep_intermediate: boolean;
  active_model_id: string;
  max_concurrent_jobs: number;
}

export const DEFAULT_PREFS: Prefs = {
  theme: "light",
  density: "compact",
  accent: "indigo",
  font: "inter",
  default_format: "srt",
  save_location: "~/Movies/Subs",
  open_when_done: true,
  max_chars_per_line: 28,
  max_link_quality: "480p",
  browser_cookies: "",
  concurrent_downloads: 2,
  auto_vad: true,
  language_hints: ["zh", "en"],
  keep_intermediate: false,
  active_model_id: "breeze-asr-q5k",
  max_concurrent_jobs: 3,
};

export interface DepStatus {
  id: string;
  installed: boolean;
  version: string | null;
  path: string | null;
  brew_installed: boolean;
  latest: string | null;
}

export interface ModelInfo {
  id: string;
  display_name: string;
  filename: string;
  size_bytes: number;
  download_url: string | null;
  sha256: string | null;
  installed: boolean;
  languages: string;
  ram_label: string;
  accuracy: number;
  speed_label: string;
  notes: string;
  is_default: boolean;
}

export type JobState =
  | "queued"
  | "running"
  | "paused"
  | "done"
  | "failed"
  | "cancelled";

export type JobSource =
  | { kind: "url"; url: string; provider: Provider | null }
  | { kind: "file"; path: string };

export interface JobOptions {
  model_id: string;
  language: string | null;
  formats: SubFormat[];
  output_dir: string | null;
  speed_2x: boolean;
  trim_trailing_silence: boolean;
  keep_intermediate: boolean;
}

export interface JobStats {
  word_count: number;
  segment_count: number;
  avg_confidence: number | null;
  run_time_sec: number;
}

export interface JobSnapshot {
  id: string;
  source: JobSource;
  title: string;
  provider: Provider;
  duration_sec: number | null;
  state: JobState;
  active_step: number;
  progress: number;
  started_at: number;
  finished_at: number | null;
  output_files: string[];
  last_log_line: string;
  eta_sec: number | null;
  stats: JobStats | null;
  error: string | null;
}

export interface HistoryItem {
  id: string;
  job_id: string;
  source_kind: "url" | "file";
  source_value: string;
  provider: Provider;
  title: string;
  duration_sec: number | null;
  model_id: string;
  language: string | null;
  output_dir: string;
  output_files: string[];
  word_count: number | null;
  segment_count: number | null;
  avg_confidence: number | null;
  started_at: number;
  finished_at: number;
  run_time_sec: number | null;
}

export interface HardwareInfo {
  cpu_brand: string;
  cores: number;
  ram_gb: number;
  metal_available: boolean;
}

export interface InstallStdoutLine {
  install_id: string;
  line: string;
  tone: "good" | "warn" | "bad" | "dim";
}

export interface JobProgressPayload {
  job_id: string;
  step_index: number;
  step_id: string;
  progress: number;
  message: string;
  eta_sec: number | null;
}

export interface JobStepPayload {
  job_id: string;
  step_index: number;
  step_id: string;
  status: "started" | "finished";
}

export interface JobLogPayload {
  job_id: string;
  step_id: string;
  line: string;
  stream: "stdout" | "stderr";
}

export interface JobDonePayload {
  job_id: string;
  output_files: string[];
  stats: JobStats;
}

export interface JobFailedPayload {
  job_id: string;
  step_id: string;
  error: string;
}

export interface ModelDownloadProgress {
  model_id: string;
  bytes_done: number;
  bytes_total: number | null;
  speed_bps: number;
}
