import { create } from "zustand";
import {
  DEFAULT_PREFS,
  type DepStatus,
  type HistoryItem,
  type JobSnapshot,
  type ModelInfo,
  type PageId,
  type Prefs,
  type Scene,
  type SubFormat,
} from "./types";

interface AppStore {
  prefs: Prefs;
  page: PageId;
  scene: Scene;
  format: SubFormat;
  jobs: JobSnapshot[];
  history: HistoryItem[];
  models: ModelInfo[];
  deps: DepStatus[];
  selectedJobId: string | null;
  setPrefs: (patch: Partial<Prefs>) => void;
  setPage: (page: PageId) => void;
  setScene: (scene: Scene) => void;
  setFormat: (fmt: SubFormat) => void;
  setJobs: (jobs: JobSnapshot[]) => void;
  upsertJob: (job: JobSnapshot) => void;
  patchJob: (id: string, patch: Partial<JobSnapshot>) => void;
  removeJob: (id: string) => void;
  setHistory: (items: HistoryItem[]) => void;
  setModels: (models: ModelInfo[]) => void;
  setDeps: (deps: DepStatus[]) => void;
  selectJob: (id: string | null) => void;
}

export const useApp = create<AppStore>((set) => ({
  prefs: DEFAULT_PREFS,
  page: "inbox",
  scene: "ready",
  format: "srt",
  jobs: [],
  history: [],
  models: [],
  deps: [],
  selectedJobId: null,
  setPrefs: (patch) => set((s) => ({ prefs: { ...s.prefs, ...patch } })),
  setPage: (page) => set({ page }),
  setScene: (scene) => set({ scene }),
  setFormat: (format) => set({ format }),
  setJobs: (jobs) => set({ jobs }),
  upsertJob: (job) =>
    set((s) => {
      const idx = s.jobs.findIndex((j) => j.id === job.id);
      if (idx < 0) return { jobs: [job, ...s.jobs] };
      const next = s.jobs.slice();
      next[idx] = job;
      return { jobs: next };
    }),
  patchJob: (id, patch) =>
    set((s) => {
      const idx = s.jobs.findIndex((j) => j.id === id);
      if (idx < 0) return {};
      const next = s.jobs.slice();
      next[idx] = { ...next[idx], ...patch };
      return { jobs: next };
    }),
  removeJob: (id) => set((s) => ({ jobs: s.jobs.filter((j) => j.id !== id) })),
  setHistory: (history) => set({ history }),
  setModels: (models) => set({ models }),
  setDeps: (deps) => set({ deps }),
  selectJob: (selectedJobId) => set({ selectedJobId }),
}));

export const ACCENTS: Record<string, { hex: string; h: number }> = {
  indigo: { hex: "#4f46e5", h: 270 },
  blue: { hex: "#2563eb", h: 250 },
  teal: { hex: "#0d9488", h: 190 },
  rose: { hex: "#e11d48", h: 15 },
};

export const FONTS: Record<string, { ui: string; label: string }> = {
  inter: {
    ui: "'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    label: "Inter",
  },
  plex: {
    ui: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    label: "IBM Plex Sans",
  },
  sf: {
    ui: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif",
    label: "System (SF)",
  },
  noto: {
    ui: "'Noto Sans TC', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    label: "Noto Sans TC",
  },
};
