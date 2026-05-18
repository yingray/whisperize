import { useState } from "react";
import { Btn } from "../lib/atoms";
import { I } from "../lib/icons";
import { ModelTable } from "../components/ModelTable";
import { useApp } from "../state/store";

export function ModelsView({
  onDownload,
}: {
  onDownload?: (id: string) => void;
}) {
  const models = useApp((s) => s.models);
  const prefs = useApp((s) => s.prefs);
  const [sel, setSel] = useState<string | null>(prefs.active_model_id);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <div style={{ fontSize: 22, fontWeight: 700 }}>Whisper models</div>
        <div style={{ fontSize: 12.5, color: "var(--text-2)", marginTop: 4 }}>
          Models run locally. Downloads are stored in{" "}
          <code>~/Library/Application Support/Whisperize/models</code>.
        </div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <div className="seg">
          <button aria-pressed>All</button>
          <button aria-pressed={false}>Installed</button>
          <button aria-pressed={false}>Available</button>
        </div>
        <div style={{ flex: 1 }} />
        <Btn icon={<I.refresh width={11} height={11} />}>Check updates</Btn>
      </div>
      <ModelTable
        models={models}
        selected={sel}
        onSelect={setSel}
        onDownload={onDownload}
      />
    </div>
  );
}
