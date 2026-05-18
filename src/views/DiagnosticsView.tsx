import { Btn, Card, Pill, Section } from "../lib/atoms";
import { I } from "../lib/icons";
import { DEPS, DepRow, type DepUiState } from "../components/DepRow";
import { useApp } from "../state/store";
import type { HardwareInfo } from "../state/types";

function depToUi(
  depId: string,
  deps: ReturnType<typeof useApp.getState>["deps"],
): DepUiState {
  const found = deps.find((d) => d.id === depId);
  if (!found) return { kind: "missing" };
  if (!found.installed) return { kind: "missing" };
  if (found.latest && found.version && found.latest !== found.version) {
    return { kind: "update", version: found.version, latest: found.latest };
  }
  return { kind: "installed", version: found.version ?? "" };
}

export function DiagnosticsView({
  hardware,
  onRecheck,
  onShowModelsFolder,
  installedModels,
}: {
  hardware: HardwareInfo | null;
  onRecheck?: () => void;
  onShowModelsFolder?: () => void;
  installedModels: { name: string; size_bytes: number; is_default: boolean }[];
}) {
  const deps = useApp((s) => s.deps);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        maxWidth: 760,
        margin: "0 auto",
        width: "100%",
      }}
    >
      <div>
        <div style={{ fontSize: 18, fontWeight: 700 }}>System check</div>
        <div style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 4 }}>
          Make sure the command-line tools and models Whisperize relies on are
          healthy.
        </div>
      </div>

      <Section
        title="Command-line tools"
        action={
          <Btn
            size="sm"
            icon={<I.refresh width={11} height={11} />}
            onClick={onRecheck}
          >
            Re-check
          </Btn>
        }
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {DEPS.map((d) => (
            <DepRow key={d.id} dep={d} state={depToUi(d.id, deps)} />
          ))}
        </div>
      </Section>

      <Section
        title="Models"
        action={
          <Btn
            size="sm"
            icon={<I.folder width={11} height={11} />}
            onClick={onShowModelsFolder}
          >
            Show folder
          </Btn>
        }
      >
        <Card padded={false}>
          {installedModels.length === 0 && (
            <div
              style={{
                padding: 18,
                textAlign: "center",
                color: "var(--text-3)",
                fontSize: 12,
              }}
            >
              No models installed.
            </div>
          )}
          {installedModels.map((m, i, arr) => (
            <div
              key={m.name}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "11px 14px",
                borderBottom:
                  i < arr.length - 1 ? "0.5px solid var(--line)" : 0,
              }}
            >
              <I.file
                width={15}
                height={15}
                style={{ color: "var(--text-3)" }}
              />
              <div style={{ fontSize: 13, fontFamily: "var(--font-mono)" }}>
                {m.name}
              </div>
              <div style={{ flex: 1 }} />
              <div style={{ fontSize: 11.5, color: "var(--text-3)" }}>
                {Math.round(m.size_bytes / 1e6)} MB
              </div>
              <Pill tone="good">
                {m.is_default ? "Installed · Default" : "Installed"}
              </Pill>
            </div>
          ))}
        </Card>
      </Section>

      {hardware && (
        <Section title="Hardware acceleration">
          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background:
                    "linear-gradient(135deg, oklch(0.7 0.18 280), oklch(0.65 0.18 320))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                }}
              >
                <I.cpu width={18} height={18} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>
                  {hardware.metal_available
                    ? "Apple Metal acceleration"
                    : "CPU only"}
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    color: "var(--text-3)",
                    marginTop: 2,
                  }}
                >
                  {hardware.cpu_brand} · {hardware.ram_gb} GB ·{" "}
                  {hardware.metal_available
                    ? "Metal kernels enabled"
                    : "no Metal"}
                </div>
              </div>
              <Pill tone={hardware.metal_available ? "good" : "warn"}>
                <I.check width={10} height={10} />{" "}
                {hardware.metal_available ? "Active" : "Limited"}
              </Pill>
            </div>
          </Card>
        </Section>
      )}
    </div>
  );
}
